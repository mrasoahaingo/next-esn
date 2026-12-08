import { getWritable } from 'workflow';
import { createCoalescingEmitter } from '@/lib/workflow/throttled-emitter';
import { streamText, Output, type FlexibleSchema, type LanguageModel } from 'ai';
import { getSupabase } from '@/lib/utils/supabase';
import { createGatewayLanguageModel, llmFactualGenerationSettings } from '@/lib/ai';
import { logAiUsage } from '@/lib/services/ai-usage.service';
import { mergePositioningPartial } from '@/lib/services/positioning-analysis-merge';
import {
  positioningAnalysisSchema,
  jobPostingAnalysisSchema,
  type PositioningAnalysis,
  type ExtractedCV,
  type JobPostingAnalysis,
  positioningSkillMatchesSchema,
  positioningExperienceRelevanceSchema,
  positioningGapsSchema,
  positioningQuestionsSchema,
  positioningSynthesisSchema,
  type PositioningRubric,
  type PositioningSkillMatch,
} from '@/lib/schema';
import {
  analysisPhaseAnswersOnly,
  buildAnalysisUserContent,
  buildMissionPositionHeadline,
  buildPositioningSynthesisUserContent,
  normalizePositioningAnswers,
  parsePositioningAnswers,
} from '@/lib/services/positioning.service';
import { annotateSkillMatchesEvidence, buildEvidenceCorpus } from '@/lib/services/positioning-evidence';
import {
  SKILL_JUDGEMENTS,
  capConfidence,
  computeRubricScore,
  hasScoringRubric,
  mergeSkillJudgements,
  rubricConfidenceNote,
  scoringKeyPoints,
} from '@/lib/services/positioning-rubric-score';
import { prepareCvForMatchingPrompt, totalExperienceYears } from '@/lib/utils/cv-experience-time';
import { withMandatoryJobPostingLists } from '@/lib/services/job-posting-analysis.service';
import { mergeMatchingWeights } from '@/lib/config/matching-weights';
import { getOrganizationSettings, toPositioningPromptBranding } from '@/lib/utils/org-settings';
import type {
  PositioningAnalysisBranch,
  PositioningAnalysisStreamMeta,
} from '@/lib/types/positioning-analysis-stream';
import { workflowLastErrorSchema } from '@/lib/types/workflow-last-error';
import { attachWorkflowStepKey, readWorkflowStepKey } from '@/lib/utils/workflow-step-error';
import { resolveLlmTask } from '@/lib/llm/resolve-task';
import { TASK_KEY, type TaskKey } from '@/lib/llm/task-keys';
import type { PositioningAnalysisModelsSnapshot } from '@/lib/types/positioning-analysis-models';
import { logPositioningAnalysisSnapshot } from '@/lib/services/positioning-analysis-snapshot-log';
import { sanitizeForJsonb, type JsonbSanitizeMeta } from '@/lib/utils/pg-jsonb-safe';

async function fetchAndAnalyze(positioningId: string) {
  'use step';

  const supabase = getSupabase();

  const { data: positioning, error: fetchError } = await supabase
    .from('positionings')
    .select('*, candidates(*), missions(job_analysis, title, company)')
    .eq('id', positioningId)
    .single();

  if (fetchError || !positioning) throw new Error('Positioning not found');

  const candidate = positioning.candidates;
  if (!candidate?.extracted_data) throw new Error('CV not extracted yet');

  const cv = candidate.extracted_data as ExtractedCV;
  const jobDescription = positioning.job_description as string;

  const missionRow = positioning.missions as
    | { job_analysis: unknown; title?: string | null; company?: string | null }
    | null
    | undefined;
  let jobAnalysis: JobPostingAnalysis | null = null;
  if (missionRow?.job_analysis != null && typeof missionRow.job_analysis === 'object') {
    const parsed = jobPostingAnalysisSchema.safeParse(missionRow.job_analysis);
    jobAnalysis = withMandatoryJobPostingLists(
      parsed.success ? parsed.data : (missionRow.job_analysis as JobPostingAnalysis),
    );
  }

  // Même instant pour le prompt et pour la durée des expériences qui portent les preuves.
  const referenceDate = new Date();
  const promptOptions = { positionHeadline: buildMissionPositionHeadline(missionRow), referenceDate };

  const orgId = positioning.org_id as string | null | undefined;
  const orgSettings = orgId ? await getOrganizationSettings(orgId) : null;
  const matchingWeights = mergeMatchingWeights(orgSettings?.matching_weights);
  const branding = toPositioningPromptBranding(orgSettings);
  const brandCtx = {
    displayName: branding.displayName,
    brandContextBlock: branding.brandContextBlock,
  };

  const priorAnswers = analysisPhaseAnswersOnly(parsePositioningAnswers(positioning.answers));

  const userContent = buildAnalysisUserContent(
    cv,
    jobDescription,
    jobAnalysis,
    matchingWeights,
    promptOptions,
    priorAnswers,
  );

  const workflowRunId = (positioning.workflow_run_id as string | null) ?? null;
  const positioningRowId = positioning.id as string;
  const candidateRowId = positioning.candidate_id as string;

  const startTime = Date.now();
  const encoder = new TextEncoder();
  const writable = getWritable<Uint8Array>();
  const writer = writable.getWriter();
  let chunkIndex = 0;

  const acc: Partial<PositioningAnalysis> = {};
  const activeBranches = new Set<PositioningAnalysisBranch>();

  let lock = Promise.resolve();
  const runLocked = (fn: () => Promise<void>) => {
    const next = lock.then(fn, fn);
    lock = next.catch(() => {});
    return next;
  };

  const emit = async () => {
    const snapshot = { ...acc };
    const meta: PositioningAnalysisStreamMeta = {
      phase: activeBranches.has('synthesis') ? 'synthesizing' : 'extracting',
      activeBranches: [...activeBranches],
    };
    await writer.write(
      encoder.encode(JSON.stringify({ index: chunkIndex++, data: snapshot, meta }) + '\n'),
    );
  };

  // Une écriture par partiel saturerait le flux persistant (certains modèles livrent des
  // centaines de partiels) : écritures espacées, état complet garanti par flush().
  const emitter = createCoalescingEmitter({ emit });

  async function consumeBranch<T>(
    languageModel: LanguageModel,
    system: string,
    schema: FlexibleSchema<T>,
    outputName: string,
    branch: PositioningAnalysisBranch,
    taskKey: TaskKey,
    gatewayModelId: string,
  ): Promise<void> {
    try {
      const branchStart = Date.now();
      const result = streamText({
        ...llmFactualGenerationSettings,
        model: languageModel,
        system,
        messages: [{ role: 'user', content: userContent }],
        output: Output.object({ schema, name: outputName }),
      });

      let branchStarted = false;

      for await (const partial of result.partialOutputStream) {
        await runLocked(async () => {
          if (!branchStarted) {
            branchStarted = true;
            activeBranches.add(branch);
          }
          mergePositioningPartial(acc, partial as Partial<PositioningAnalysis>);
          await emitter.request();
        });
      }

      await runLocked(async () => {
        activeBranches.delete(branch);
        await emitter.flush();
      });

      const usage = await result.usage;
      const output = await result.output;

      await logAiUsage(supabase, {
        operation: 'analysis',
        positioningId: positioningRowId,
        candidateId: candidateRowId,
        orgId: orgId ?? undefined,
        aiModel: gatewayModelId,
        taskKey,
        durationMs: Date.now() - branchStart,
        usage,
        inputPayload: { system, messages: [{ role: 'user', content: userContent }] },
        outputPayload: output,
        workflowRunId,
      });
    } catch (e) {
      throw attachWorkflowStepKey(e, branch);
    }
  }

  /**
   * Un jugement de plus de la branche « compétences », hors flux : il ne s'affiche pas, il
   * sert au jugement médian. Un échec ne fait pas échouer l'analyse (`null`).
   */
  async function judgeSkillsAgain(
    languageModel: LanguageModel,
    system: string,
    gatewayModelId: string,
  ): Promise<PositioningSkillMatch[] | null> {
    try {
      const started = Date.now();
      const result = streamText({
        ...llmFactualGenerationSettings,
        model: languageModel,
        system,
        messages: [{ role: 'user', content: userContent }],
        output: Output.object({ schema: positioningSkillMatchesSchema, name: 'positioning_skills' }),
      });
      for await (const partial of result.partialOutputStream) void partial;
      const usage = await result.usage;
      const output = await result.output;
      await logAiUsage(supabase, {
        operation: 'analysis',
        positioningId: positioningRowId,
        candidateId: candidateRowId,
        orgId: orgId ?? undefined,
        aiModel: gatewayModelId,
        taskKey: TASK_KEY.POSITIONING_ANALYSIS_SKILLS,
        durationMs: Date.now() - started,
        usage,
        inputPayload: { system, messages: [{ role: 'user', content: userContent }] },
        outputPayload: output,
        workflowRunId,
      });
      return output.skillMatches;
    } catch (e) {
      console.warn('Positioning analysis: an extra skills judgement failed', {
        positioningId,
        message: e instanceof Error ? e.message : String(e),
      });
      return null;
    }
  }

  try {
    const [rSk, rEx, rGa, rQu] = await Promise.all([
      resolveLlmTask(supabase, {
        taskKey: TASK_KEY.POSITIONING_ANALYSIS_SKILLS,
        orgId: orgId ?? null,
        context: brandCtx,
      }),
      resolveLlmTask(supabase, {
        taskKey: TASK_KEY.POSITIONING_ANALYSIS_EXPERIENCES,
        orgId: orgId ?? null,
        context: brandCtx,
      }),
      resolveLlmTask(supabase, {
        taskKey: TASK_KEY.POSITIONING_ANALYSIS_GAPS,
        orgId: orgId ?? null,
        context: brandCtx,
      }),
      resolveLlmTask(supabase, {
        taskKey: TASK_KEY.POSITIONING_ANALYSIS_QUESTIONS,
        orgId: orgId ?? null,
        context: brandCtx,
      }),
    ]);

    // Avec un barème, la branche « compétences » est jugée SKILL_JUDGEMENTS fois : sur les
    // critères limites le modèle hésite d'un passage à l'autre, et c'est le jugement médian,
    // critère par critère, qui compte. Le premier jugement alimente le flux ; s'il échoue
    // alors qu'un autre a abouti, l'analyse continue avec ceux qui restent.
    const extraJudgements = hasScoringRubric(jobAnalysis?.keyPoints) ? SKILL_JUDGEMENTS - 1 : 0;
    let firstSkillsError: unknown = null;
    const extraSkills = Promise.all(
      Array.from({ length: extraJudgements }, () =>
        judgeSkillsAgain(
          createGatewayLanguageModel(rSk.gatewayModelId, rSk.useExtractJson),
          rSk.systemPrompt,
          rSk.gatewayModelId,
        ),
      ),
    );

    await Promise.all([
      consumeBranch(
        createGatewayLanguageModel(rSk.gatewayModelId, rSk.useExtractJson),
        rSk.systemPrompt,
        positioningSkillMatchesSchema,
        'positioning_skills',
        'skills',
        TASK_KEY.POSITIONING_ANALYSIS_SKILLS,
        rSk.gatewayModelId,
      ).catch(async (e: unknown) => {
        if (extraJudgements === 0) throw e;
        firstSkillsError = e;
        await runLocked(async () => {
          activeBranches.delete('skills');
        });
      }),
      consumeBranch(
        createGatewayLanguageModel(rEx.gatewayModelId, rEx.useExtractJson),
        rEx.systemPrompt,
        positioningExperienceRelevanceSchema,
        'positioning_experiences',
        'experiences',
        TASK_KEY.POSITIONING_ANALYSIS_EXPERIENCES,
        rEx.gatewayModelId,
      ),
      consumeBranch(
        createGatewayLanguageModel(rGa.gatewayModelId, rGa.useExtractJson),
        rGa.systemPrompt,
        positioningGapsSchema,
        'positioning_gaps',
        'gaps',
        TASK_KEY.POSITIONING_ANALYSIS_GAPS,
        rGa.gatewayModelId,
      ),
      consumeBranch(
        createGatewayLanguageModel(rQu.gatewayModelId, rQu.useExtractJson),
        rQu.systemPrompt,
        positioningQuestionsSchema,
        'positioning_questions',
        'questions',
        TASK_KEY.POSITIONING_ANALYSIS_QUESTIONS,
        rQu.gatewayModelId,
      ),
    ]);

    // Preuves et barème (phase 15) : les citations de la branche « compétences » sont
    // vérifiées contre le CV que le modèle a lu et les réponses du recruteur, puis le score
    // est calculé sur le barème. Émis avant la synthèse : l'écran voit les citations vérifiées
    // et le score pendant que le résumé s'écrit.
    const extraSkillMatches = (await extraSkills).filter((list): list is PositioningSkillMatch[] => list !== null);
    const rawJudgements: PositioningSkillMatch[][] = [
      ...(firstSkillsError === null ? [acc.skillMatches ?? []] : []),
      ...extraSkillMatches,
    ];
    if (rawJudgements.length === 0) {
      throw attachWorkflowStepKey(firstSkillsError ?? new Error('No skills judgement'), 'skills');
    }

    let rubric: PositioningRubric = { method: 'model', reason: 'no_rubric', criteria: [] };
    await runLocked(async () => {
      const cvRead = prepareCvForMatchingPrompt(cv, referenceDate);
      const corpus = buildEvidenceCorpus(cvRead, {
        referenceDate,
        recruiterTexts: Object.values(normalizePositioningAnswers(priorAnswers)),
      });
      // Le niveau d'expertise attendu est jugé avec les points clés du barème, en tête.
      const judgedKeyPoints = scoringKeyPoints(jobAnalysis);
      const merged = mergeSkillJudgements({
        keyPoints: judgedKeyPoints,
        judgements: rawJudgements.map((list) => annotateSkillMatchesEvidence(list, corpus, judgedKeyPoints)),
      });
      acc.skillMatches = merged.skillMatches;
      rubric = computeRubricScore({
        keyPoints: judgedKeyPoints,
        skillMatches: merged.skillMatches,
        judgementSplits: merged.splits,
        level: {
          candidateYears: totalExperienceYears(cvRead, referenceDate),
          requiredYears: jobAnalysis?.expectedExpertiseLevel?.minYearsHint,
        },
      });
      acc.rubric = rubric;
      if (rubric.method === 'rubric') acc.matchScore = rubric.score;
      await emitter.flush();
    });
    const scoreIsComputed = rubric.method === 'rubric';

    const rSyn = await resolveLlmTask(supabase, {
      taskKey: TASK_KEY.POSITIONING_ANALYSIS_SYNTHESIS,
      orgId: orgId ?? null,
      context: brandCtx,
    });

    try {
      const synthesisUserText = buildPositioningSynthesisUserContent(
        cv,
        jobDescription,
        acc,
        jobAnalysis,
        matchingWeights,
        promptOptions,
        priorAnswers,
      );
      const synStart = Date.now();
      const synthesisResult = streamText({
        ...llmFactualGenerationSettings,
        model: createGatewayLanguageModel(rSyn.gatewayModelId, rSyn.useExtractJson),
        system: rSyn.systemPrompt,
        messages: [
          {
            role: 'user',
            content: synthesisUserText,
          },
        ],
        output: Output.object({ schema: positioningSynthesisSchema, name: 'positioning_synthesis' }),
      });

      let synStarted = false;
      for await (const partial of synthesisResult.partialOutputStream) {
        await runLocked(async () => {
          if (!synStarted) {
            synStarted = true;
            activeBranches.add('synthesis');
          }
          const patch = { ...(partial as Partial<PositioningAnalysis>) };
          // Score calculé : celui que le modèle écrit n'est jamais affiché (il est gardé à part, pour l'audit).
          if (scoreIsComputed) delete patch.matchScore;
          mergePositioningPartial(acc, patch);
          await emitter.request();
        });
      }

      await runLocked(async () => {
        activeBranches.delete('synthesis');
        await emitter.flush();
      });

      const synUsage = await synthesisResult.usage;
      const synOutput = await synthesisResult.output;

      if (scoreIsComputed) {
        await runLocked(async () => {
          acc.matchScore = rubric.score;
          if (typeof synOutput?.matchScore === 'number') acc.modelMatchScore = synOutput.matchScore;
          acc.matchScoreConfidence = capConfidence(acc.matchScoreConfidence, rubric, acc.modelMatchScore);
          const rubricNote = rubricConfidenceNote(rubric, acc.modelMatchScore);
          if (rubricNote) {
            acc.matchScoreConfidenceNote = [acc.matchScoreConfidenceNote?.trim(), rubricNote].filter(Boolean).join(' ');
          }
          await emitter.flush();
        });
      }
      await logAiUsage(supabase, {
        operation: 'analysis',
        positioningId: positioningRowId,
        candidateId: candidateRowId,
        orgId: orgId ?? undefined,
        aiModel: rSyn.gatewayModelId,
        taskKey: TASK_KEY.POSITIONING_ANALYSIS_SYNTHESIS,
        durationMs: Date.now() - synStart,
        usage: synUsage,
        inputPayload: {
          system: rSyn.systemPrompt,
          messages: [{ role: 'user', content: synthesisUserText }],
        },
        outputPayload: synOutput,
        workflowRunId,
      });
    } catch (e) {
      throw attachWorkflowStepKey(e, 'synthesis');
    }

    const parsed = positioningAnalysisSchema.safeParse(acc);
    const object = parsed.success ? parsed.data : acc;

    if (!parsed.success) {
      console.warn('Positioning analysis schema validation warning:', parsed.error.flatten());
    }

    const durationMs = Date.now() - startTime;

    const analysisModels: PositioningAnalysisModelsSnapshot = {
      byTask: {
        [TASK_KEY.POSITIONING_ANALYSIS_SKILLS]: rSk.gatewayModelId,
        [TASK_KEY.POSITIONING_ANALYSIS_EXPERIENCES]: rEx.gatewayModelId,
        [TASK_KEY.POSITIONING_ANALYSIS_GAPS]: rGa.gatewayModelId,
        [TASK_KEY.POSITIONING_ANALYSIS_QUESTIONS]: rQu.gatewayModelId,
        [TASK_KEY.POSITIONING_ANALYSIS_SYNTHESIS]: rSyn.gatewayModelId,
      },
      uniqueModels: Array.from(
        new Set([
          rSk.gatewayModelId,
          rEx.gatewayModelId,
          rGa.gatewayModelId,
          rQu.gatewayModelId,
          rSyn.gatewayModelId,
        ]),
      ).sort((a, b) => a.localeCompare(b)),
    };

    let persisted = false;

    if (object) {
      // Assainissement AVANT écriture : un NUL ou un surrogate isolé produit par le
      // modèle ferait échouer l'update jsonb et perdrait toute l'analyse.
      const sanitizeMeta: JsonbSanitizeMeta = { removedChars: 0, paths: [] };
      const safeObject = sanitizeForJsonb(object, sanitizeMeta);
      const safePriorAnswers = sanitizeForJsonb(priorAnswers, sanitizeMeta);
      const safeAnalysisModels = sanitizeForJsonb(analysisModels, sanitizeMeta);

      const { error: updateError } = await supabase
        .from('positionings')
        .update({
          analysis: safeObject,
          status: 'analyzed',
          ai_analysis_duration_ms: durationMs,
          workflow_run_id: null,
          workflow_last_error: null,
          analysis_recruiter_answers: safePriorAnswers,
          ai_analysis_models: safeAnalysisModels,
        })
        .eq('id', positioningId);

      if (updateError) {
        throw new Error('saveAnalysis DB update failed: ' + updateError.message);
      }

      persisted = true;

      if (sanitizeMeta.removedChars > 0) {
        // Jamais le contenu du payload : uniquement le volume et les chemins touchés.
        console.warn('Positioning analysis jsonb sanitization', {
          positioningId,
          removedChars: sanitizeMeta.removedChars,
          paths: sanitizeMeta.paths,
        });
      }

      const orgIdForLog = positioning.org_id as string | null;
      if (orgIdForLog) {
        const { data: row } = await supabase
          .from('positionings')
          .select('answers, candidate_id')
          .eq('id', positioningId)
          .single();

        const candId = (row?.candidate_id as string | undefined) ?? positioning.candidate_id;
        if (candId) {
          await logPositioningAnalysisSnapshot(supabase, {
            positioningId,
            candidateId: candId,
            orgId: orgIdForLog,
            reason: 'workflow_completed',
            analysis: object,
            answers: row?.answers ?? null,
            aiAnalysisModels: analysisModels,
            durationMs,
          });
        }
      }
    }

    return { positioningId, durationMs, persisted };
  } finally {
    emitter.close();
    writer.releaseLock();
  }
}

// Un rejeu de ce step relance TOUS ses appels LLM et produit donc une sortie neuve : il peut
// rattraper un aléa de génération (sortie malformée, caractère interdit) ou une panne
// passagère. Mais chaque tentative est facturée en entier, d'où un plafond à 1 : une
// seconde chance, jamais plus — 3 rejeux
// = 15 appels sur une analyse de positionnement. La relance reste possible à la main via
// le bouton « Relancer l'analyse ».
fetchAndAnalyze.maxRetries = 1;

async function closeAnalysisStream() {
  'use step';

  const writable = getWritable<Uint8Array>();
  await writable.close();
}

async function handleWorkflowError(
  recordId: string,
  table: 'candidates' | 'positionings',
  error: unknown,
  ctx?: { stepKey?: string },
) {
  'use step';

  const supabase = getSupabase();
  const errorMessage = error instanceof Error ? error.message : 'Unknown error';
  const stepKey = ctx?.stepKey ?? readWorkflowStepKey(error) ?? 'unknown';
  const workflowLastError = workflowLastErrorSchema.parse({
    stepKey,
    message: errorMessage,
  });

  // supabase-js ne lève pas : sans ce contrôle, un échec laisserait la ligne bloquée en
  // `analyzing` alors qu'une erreur a bien eu lieu. On logue sans lever : on est déjà dans
  // le chemin d'erreur, lever masquerait l'erreur initiale et empêcherait l'écriture du
  // frame d'erreur dans le flux.
  const { error: statusUpdateError } = await supabase
    .from(table)
    .update({
      status: 'error',
      workflow_run_id: null,
      workflow_last_error: workflowLastError,
    })
    .eq('id', recordId);

  if (statusUpdateError) {
    console.error('handleWorkflowError status update failed', {
      table,
      recordId,
      stepKey,
      supabaseError: statusUpdateError.message,
    });
  }

  // Write error frame to NDJSON stream so connected clients see it
  const writable = getWritable<Uint8Array>();
  const writer = writable.getWriter();
  const encoder = new TextEncoder();
  try {
    await writer.write(
      encoder.encode(
        JSON.stringify({
          error: errorMessage,
          ...(stepKey !== 'unknown' ? { stepKey } : {}),
        }) + '\n',
      ),
    );
  } finally {
    writer.releaseLock();
    await writable.close();
  }
}
handleWorkflowError.maxRetries = 0;

export async function positioningAnalyzeWorkflow(positioningId: string) {
  'use workflow';

  try {
    const result = await fetchAndAnalyze(positioningId);
    await closeAnalysisStream();
    return { positioningId: result.positioningId, durationMs: result.durationMs };
  } catch (error) {
    await handleWorkflowError(positioningId, 'positionings', error);
    throw error;
  }
}
