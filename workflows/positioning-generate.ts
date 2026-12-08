import { getWritable } from 'workflow';
import { createCoalescingEmitter } from '@/lib/workflow/throttled-emitter';
import { streamText, Output, type FlexibleSchema, type LanguageModel } from 'ai';
import { getSupabase } from '@/lib/utils/supabase';
import { createGatewayLanguageModel, llmFactualGenerationSettings } from '@/lib/ai';
import { logAiUsage } from '@/lib/services/ai-usage.service';
import type { PositioningAnalysisModelsSnapshot } from '@/lib/types/positioning-analysis-models';
import {
  mergePositioningOutputPartial,
  type PositioningGenerateAccumulator,
} from '@/lib/services/positioning-generate-merge';
import {
  positioningOutputSchema,
  jobPostingAnalysisSchema,
  type ExtractedCV,
  type JobPostingAnalysis,
  type PositioningAnalysis,
  type PositioningOutput,
  positioningTailoredCvPartSchema,
  positioningEmailPartSchema,
  positioningEmailFirstContactPartSchema,
  positioningEmailBulletPointsPartSchema,
  positioningCandidateEmailPartSchema,
} from '@/lib/schema';
import {
  buildGenerateUserContent,
  buildMissionPositionHeadline,
  parsePositioningAnswers,
} from '@/lib/services/positioning.service';
import { computeReferenceYearsOfExperience, prepareCvForMatchingPrompt } from '@/lib/utils/cv-experience-time';
import { withMandatoryJobPostingLists } from '@/lib/services/job-posting-analysis.service';
import { mergeMatchingWeights } from '@/lib/config/matching-weights';
import { getOrganizationSettings, toPositioningPromptBranding } from '@/lib/utils/org-settings';
import { clerkClient } from '@clerk/nextjs/server';
import type {
  PositioningGenerateBranch,
  PositioningGenerateMode,
  PositioningGenerateStreamMeta,
} from '@/lib/types/positioning-generate-stream';
import { workflowLastErrorSchema } from '@/lib/types/workflow-last-error';
import { attachWorkflowStepKey, readWorkflowStepKey } from '@/lib/utils/workflow-step-error';
import { resolveLlmTask } from '@/lib/llm/resolve-task';
import { TASK_KEY, type TaskKey } from '@/lib/llm/task-keys';
import { sanitizeForJsonb, type JsonbSanitizeMeta } from '@/lib/utils/pg-jsonb-safe';
import { sanitizeExtractedCv } from '@/lib/utils/cv-sanitize';
import { enforceTailoredCvIntegrity } from '@/lib/services/tailored-cv-integrity';

async function fetchAndGenerate(
  positioningId: string,
  answers: Record<string, unknown>,
  generateMode: PositioningGenerateMode,
) {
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
  if (!positioning.analysis) throw new Error('Analysis not done yet');

  const cv = candidate.extracted_data as ExtractedCV;
  const jobDescription = positioning.job_description as string;
  const analysis = positioning.analysis as PositioningAnalysis;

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

  const orgId = positioning.org_id as string | null | undefined;
  const orgSettings = orgId ? await getOrganizationSettings(orgId) : null;
  const matchingWeights = mergeMatchingWeights(orgSettings?.matching_weights);

  let clerkOrgName: string | undefined;
  if (orgId && !orgSettings?.display_name?.trim()) {
    try {
      const clerk = await clerkClient();
      const org = await clerk.organizations.getOrganization({ organizationId: orgId });
      clerkOrgName = org.name ?? undefined;
    } catch {
      // non-bloquant
    }
  }

  const branding = toPositioningPromptBranding(orgSettings, clerkOrgName);
  const brandCtx = {
    displayName: branding.displayName,
    brandContextBlock: branding.brandContextBlock,
  };

  // Même instant pour le prompt et pour la durée d'expérience écrite dans le CV adapté.
  const referenceDate = new Date();
  const userContent = buildGenerateUserContent(
    cv,
    jobDescription,
    analysis,
    parsePositioningAnswers(answers ?? {}),
    jobAnalysis,
    matchingWeights,
    { positionHeadline: buildMissionPositionHeadline(missionRow), referenceDate },
  );
  const referenceYears = computeReferenceYearsOfExperience(cv, referenceDate);

  const workflowRunId = (positioning.workflow_run_id as string | null) ?? null;
  const positioningRowId = positioning.id as string;
  const candidateRowId = positioning.candidate_id as string;

  const startTime = Date.now();
  const encoder = new TextEncoder();
  const writable = getWritable<Uint8Array>();
  const writer = writable.getWriter();
  let chunkIndex = 0;

  const acc: PositioningGenerateAccumulator = {};
  const activeBranches = new Set<PositioningGenerateBranch>();
  const modelsMap: Record<string, string> = {};

  let lock = Promise.resolve();
  const runLocked = (fn: () => Promise<void>) => {
    const next = lock.then(fn, fn);
    lock = next.catch(() => {});
    return next;
  };

  const emit = async () => {
    const snapshot = { ...acc };
    const meta: PositioningGenerateStreamMeta = {
      phase: 'generating',
      activeBranches: [...activeBranches],
      generateMode,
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
    branch: PositioningGenerateBranch,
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
          mergePositioningOutputPartial(acc, partial as Partial<PositioningOutput>);
          await emitter.request();
        });
      }

      await runLocked(async () => {
        activeBranches.delete(branch);
        await emitter.flush();
      });

      const usage = await result.usage;
      const output = await result.output;

      modelsMap[taskKey] = gatewayModelId;

      await logAiUsage(supabase, {
        operation: 'generation',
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

  try {
    const branchTasks: Promise<void>[] = [];

    if (generateMode === 'all') {
      const [rTc, rEm, rFc, rBp, rCe] = await Promise.all([
        resolveLlmTask(supabase, {
          taskKey: TASK_KEY.POSITIONING_GENERATE_TAILORED_CV,
          orgId: orgId ?? null,
          context: brandCtx,
        }),
        resolveLlmTask(supabase, {
          taskKey: TASK_KEY.POSITIONING_GENERATE_EMAIL,
          orgId: orgId ?? null,
          context: brandCtx,
        }),
        resolveLlmTask(supabase, {
          taskKey: TASK_KEY.POSITIONING_GENERATE_EMAIL_FIRST_CONTACT,
          orgId: orgId ?? null,
          context: brandCtx,
        }),
        resolveLlmTask(supabase, {
          taskKey: TASK_KEY.POSITIONING_GENERATE_EMAIL_BULLETS,
          orgId: orgId ?? null,
          context: brandCtx,
        }),
        resolveLlmTask(supabase, {
          taskKey: TASK_KEY.POSITIONING_GENERATE_CANDIDATE_EMAIL,
          orgId: orgId ?? null,
          context: brandCtx,
        }),
      ]);

      branchTasks.push(
        consumeBranch(
          createGatewayLanguageModel(rTc.gatewayModelId, rTc.useExtractJson),
          rTc.systemPrompt,
          positioningTailoredCvPartSchema,
          'positioning_tailored_cv',
          'tailoredCv',
          TASK_KEY.POSITIONING_GENERATE_TAILORED_CV,
          rTc.gatewayModelId,
        ),
        consumeBranch(
          createGatewayLanguageModel(rEm.gatewayModelId, rEm.useExtractJson),
          rEm.systemPrompt,
          positioningEmailPartSchema,
          'positioning_email',
          'email',
          TASK_KEY.POSITIONING_GENERATE_EMAIL,
          rEm.gatewayModelId,
        ),
        consumeBranch(
          createGatewayLanguageModel(rFc.gatewayModelId, rFc.useExtractJson),
          rFc.systemPrompt,
          positioningEmailFirstContactPartSchema,
          'positioning_email_first_contact',
          'emailFirstContact',
          TASK_KEY.POSITIONING_GENERATE_EMAIL_FIRST_CONTACT,
          rFc.gatewayModelId,
        ),
        consumeBranch(
          createGatewayLanguageModel(rBp.gatewayModelId, rBp.useExtractJson),
          rBp.systemPrompt,
          positioningEmailBulletPointsPartSchema,
          'positioning_email_bullet_points',
          'emailBulletPoints',
          TASK_KEY.POSITIONING_GENERATE_EMAIL_BULLETS,
          rBp.gatewayModelId,
        ),
        consumeBranch(
          createGatewayLanguageModel(rCe.gatewayModelId, rCe.useExtractJson),
          rCe.systemPrompt,
          positioningCandidateEmailPartSchema,
          'positioning_candidate_email',
          'candidateEmail',
          TASK_KEY.POSITIONING_GENERATE_CANDIDATE_EMAIL,
          rCe.gatewayModelId,
        ),
      );
    } else if (generateMode === 'cv') {
      const rTc = await resolveLlmTask(supabase, {
        taskKey: TASK_KEY.POSITIONING_GENERATE_TAILORED_CV,
        orgId: orgId ?? null,
        context: brandCtx,
      });
      branchTasks.push(
        consumeBranch(
          createGatewayLanguageModel(rTc.gatewayModelId, rTc.useExtractJson),
          rTc.systemPrompt,
          positioningTailoredCvPartSchema,
          'positioning_tailored_cv',
          'tailoredCv',
          TASK_KEY.POSITIONING_GENERATE_TAILORED_CV,
          rTc.gatewayModelId,
        ),
      );
    } else if (generateMode === 'emails') {
      const [rEm, rFc, rBp, rCe] = await Promise.all([
        resolveLlmTask(supabase, {
          taskKey: TASK_KEY.POSITIONING_GENERATE_EMAIL,
          orgId: orgId ?? null,
          context: brandCtx,
        }),
        resolveLlmTask(supabase, {
          taskKey: TASK_KEY.POSITIONING_GENERATE_EMAIL_FIRST_CONTACT,
          orgId: orgId ?? null,
          context: brandCtx,
        }),
        resolveLlmTask(supabase, {
          taskKey: TASK_KEY.POSITIONING_GENERATE_EMAIL_BULLETS,
          orgId: orgId ?? null,
          context: brandCtx,
        }),
        resolveLlmTask(supabase, {
          taskKey: TASK_KEY.POSITIONING_GENERATE_CANDIDATE_EMAIL,
          orgId: orgId ?? null,
          context: brandCtx,
        }),
      ]);

      branchTasks.push(
        consumeBranch(
          createGatewayLanguageModel(rEm.gatewayModelId, rEm.useExtractJson),
          rEm.systemPrompt,
          positioningEmailPartSchema,
          'positioning_email',
          'email',
          TASK_KEY.POSITIONING_GENERATE_EMAIL,
          rEm.gatewayModelId,
        ),
        consumeBranch(
          createGatewayLanguageModel(rFc.gatewayModelId, rFc.useExtractJson),
          rFc.systemPrompt,
          positioningEmailFirstContactPartSchema,
          'positioning_email_first_contact',
          'emailFirstContact',
          TASK_KEY.POSITIONING_GENERATE_EMAIL_FIRST_CONTACT,
          rFc.gatewayModelId,
        ),
        consumeBranch(
          createGatewayLanguageModel(rBp.gatewayModelId, rBp.useExtractJson),
          rBp.systemPrompt,
          positioningEmailBulletPointsPartSchema,
          'positioning_email_bullet_points',
          'emailBulletPoints',
          TASK_KEY.POSITIONING_GENERATE_EMAIL_BULLETS,
          rBp.gatewayModelId,
        ),
        consumeBranch(
          createGatewayLanguageModel(rCe.gatewayModelId, rCe.useExtractJson),
          rCe.systemPrompt,
          positioningCandidateEmailPartSchema,
          'positioning_candidate_email',
          'candidateEmail',
          TASK_KEY.POSITIONING_GENERATE_CANDIDATE_EMAIL,
          rCe.gatewayModelId,
        ),
      );
    }

    await Promise.all(branchTasks);

    // Normalise le CV adapté (« null », markdown des compétences), aligne la durée d'expérience sur
    // la valeur calculée (source de vérité, imposée aussi dans le prompt), puis émet un dernier
    // frame : le client recopie le dernier frame dans son store et l'autosauvegarde, il doit donc
    // recevoir la version corrigée (sinon il réécrirait la version brute en base).
    // Pas de forçage au rendu ni dans l'éditeur : une correction manuelle du recruteur prime ensuite.
    async function finalizeTailoredCv(): Promise<void> {
      if (!acc.tailoredCv) return;
      const tailoredCv = sanitizeExtractedCv(acc.tailoredCv);
      // Le CV retravaillé est le CV d'origine avec du gras, rien d'autre (phase 15, D-13) :
      // tout champ réécrit, ajouté ou retiré par le modèle reprend le texte d'origine.
      const { cv: conformCv } = enforceTailoredCvIntegrity(
        sanitizeExtractedCv(cv),
        tailoredCv as ExtractedCV,
      );
      // Ce que le modèle a réellement changé se mesure contre le CV qu'il a lu (préparé pour
      // le prompt : la première expérience sans fin datée y est « en cours »), pas contre le CV brut.
      const rewritten = enforceTailoredCvIntegrity(
        prepareCvForMatchingPrompt(cv, referenceDate),
        tailoredCv as ExtractedCV,
      ).restored;
      if (rewritten.length > 0) {
        // Jamais le contenu du CV : uniquement les champs remis d'origine.
        console.warn('Tailored CV integrity: fields restored from the source CV', {
          positioningId,
          count: rewritten.length,
          paths: rewritten.slice(0, 20).map((d) => d.path),
        });
      }
      if (referenceYears !== undefined && conformCv.personalInfo) {
        conformCv.personalInfo = { ...conformCv.personalInfo, yearsOfExperience: referenceYears };
      }
      acc.tailoredCv = conformCv;
      await emitter.flush();
    }
    await runLocked(finalizeTailoredCv);

    const parsed = positioningOutputSchema.safeParse(acc);
    const object = parsed.success ? parsed.data : acc;

    if (!parsed.success) {
      console.warn('Positioning output schema validation warning:', parsed.error.flatten());
    }

    const durationMs = Date.now() - startTime;

    const modelsSnapshot: PositioningAnalysisModelsSnapshot = {
      byTask: { ...modelsMap },
      uniqueModels: Array.from(new Set(Object.values(modelsMap))).sort((a, b) =>
        a.localeCompare(b),
      ),
    };

    if (!object) {
      return { positioningId, durationMs, persisted: false };
    }

    // Assainissement AVANT écriture : un NUL ou un surrogate isolé produit par le
    // modèle ferait échouer l'update jsonb et perdrait toute la génération.
    const sanitizeMeta: JsonbSanitizeMeta = { removedChars: 0, paths: [] };
    const safeObject = sanitizeForJsonb(object, sanitizeMeta);
    const safeModelsSnapshot = sanitizeForJsonb(modelsSnapshot, sanitizeMeta);

    if (generateMode === 'all') {
      const { error: updateError } = await supabase
        .from('positionings')
        .update({
          tailored_cv: safeObject.tailoredCv,
          email: safeObject.email,
          email_first_contact: safeObject.emailFirstContact,
          email_bullet_points: safeObject.emailBulletPoints,
          candidate_email: safeObject.candidateEmail,
          status: 'generated',
          ai_generation_duration_ms: durationMs,
          ai_generation_models: safeModelsSnapshot,
          workflow_run_id: null,
          workflow_last_error: null,
        })
        .eq('id', positioningId);

      if (updateError) {
        throw new Error('saveGeneration DB update failed: ' + updateError.message);
      }
    } else {
      const { data: existing } = await supabase
        .from('positionings')
        .select(
          'tailored_cv, email, email_first_contact, email_bullet_points, candidate_email, ai_generation_duration_ms, ai_generation_models',
        )
        .eq('id', positioningId)
        .single();

      const prevMs = (existing?.ai_generation_duration_ms as number | null | undefined) ?? 0;
      const nextDuration = prevMs + durationMs;

      const prevByTask =
        (existing?.ai_generation_models as { byTask?: Record<string, string> } | null)?.byTask ?? {};
      const mergedByTask = { ...prevByTask, ...safeModelsSnapshot.byTask };
      const mergedModels: PositioningAnalysisModelsSnapshot = sanitizeForJsonb(
        {
          byTask: mergedByTask,
          uniqueModels: Array.from(new Set(Object.values(mergedByTask))).sort((a, b) =>
            a.localeCompare(b),
          ),
        },
        sanitizeMeta,
      );

      if (generateMode === 'cv') {
        const { error: updateError } = await supabase
          .from('positionings')
          .update({
            tailored_cv: safeObject.tailoredCv,
            status: 'generated',
            ai_generation_duration_ms: nextDuration,
            ai_generation_models: mergedModels,
            workflow_run_id: null,
            workflow_last_error: null,
          })
          .eq('id', positioningId);

        if (updateError) {
          throw new Error('saveGeneration DB update failed: ' + updateError.message);
        }
      } else {
        const { error: updateError } = await supabase
          .from('positionings')
          .update({
            email: safeObject.email,
            email_first_contact: safeObject.emailFirstContact,
            email_bullet_points: safeObject.emailBulletPoints,
            candidate_email: safeObject.candidateEmail,
            status: 'generated',
            ai_generation_duration_ms: nextDuration,
            ai_generation_models: mergedModels,
            workflow_run_id: null,
            workflow_last_error: null,
          })
          .eq('id', positioningId);

        if (updateError) {
          throw new Error('saveGeneration DB update failed: ' + updateError.message);
        }
      }
    }

    if (sanitizeMeta.removedChars > 0) {
      // Jamais le contenu du payload : uniquement le volume et les chemins touchés.
      console.warn('Positioning generation jsonb sanitization', {
        positioningId,
        generateMode,
        removedChars: sanitizeMeta.removedChars,
        paths: sanitizeMeta.paths,
      });
    }

    return { positioningId, durationMs, persisted: true };
  } finally {
    emitter.close();
    writer.releaseLock();
  }
}

// Un rejeu de ce step relance TOUS ses appels LLM et produit donc une sortie neuve : il peut
// rattraper un aléa de génération (sortie malformée, caractère interdit) ou une panne
// passagère. Mais chaque tentative est facturée en entier, d'où un plafond à 1 : une
// seconde chance, jamais plus. La
// relance reste possible à la main via le bouton « Regénérer ».
fetchAndGenerate.maxRetries = 1;

async function closeGenerateStream() {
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
  // `generating` alors qu'une erreur a bien eu lieu. On logue sans lever : on est déjà dans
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

export async function positioningGenerateWorkflow(
  positioningId: string,
  answers: Record<string, unknown>,
  generateMode: PositioningGenerateMode = 'all',
) {
  'use workflow';

  try {
    const result = await fetchAndGenerate(positioningId, answers, generateMode);
    await closeGenerateStream();
    return { positioningId: result.positioningId, durationMs: result.durationMs };
  } catch (error) {
    await handleWorkflowError(positioningId, 'positionings', error);
    throw error;
  }
}
