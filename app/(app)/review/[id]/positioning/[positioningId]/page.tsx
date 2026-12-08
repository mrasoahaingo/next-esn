/* Hallmark · genre: modern-minimal · macrostructure: Workbench · design-system: DESIGN.md · designed-as-app · critique: P5 H5 E4 S5 R4 V4 · v2 */
'use client';

import { useLayoutEffect, useCallback, useState, useRef, useMemo, useEffect } from 'react';
import { toast } from 'sonner';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@clerk/nextjs';
import type { ExtractedCV, JobPostingAnalysis, PositioningAnalysis, PositioningOutput } from '@/lib/schema';
import {
  applyRecruiterVerdict,
  resetRecruiterVerdicts,
  scoringKeyPoints,
  type CriterionState,
} from '@/lib/services/positioning-rubric-score';
import type { PositioningAnalysisStreamMeta } from '@/lib/types/positioning-analysis-stream';
import type { PositioningGenerateStreamMeta } from '@/lib/types/positioning-generate-stream';
import { usePositioningStore } from '@/lib/stores/positioning.store';
import { useTemplateStore, fetchTemplateConfig } from '@/lib/stores/template.store';
import { usePdfPreview } from '@/lib/hooks/usePdfPreview';
import { useSessionTimer } from '@/lib/hooks/useSessionTimer';
import { useAutoSave } from '@/lib/hooks/useAutoSave';
import { useWorkflowStream } from '@/lib/hooks/useWorkflowStream';
import {
  usePositioning,
  useCandidate,
  useUpdatePositioning,
  useExportPositioning,
  useDeletePositioning,
  useCancelWorkflow,
} from '@/lib/queries';
import type { PositioningWorkflowDiagnostics } from '@/lib/queries/positionings';
import {
  computePositioningAnalysisStepStates,
  computePositioningGenerateStepStates,
  formatStepSummaryLine,
} from '@/lib/workflow/compute-step-status';
import { getFrenchStepShortLabel } from '@/lib/workflow/workflow-step-labels';
import {
  POSITIONING_ANALYSIS_SUCCESS_STATUSES,
  POSITIONING_GENERATE_SUCCESS_STATUSES,
  resolveWorkflowOutcome,
} from '@/lib/workflow/workflow-outcome';
import { resolvePositioningAnalysisFailure } from '@/lib/workflow/positioning-failure-state';
import { queryKeys } from '@/lib/queries/keys';
import { formatDuration, formatSeconds } from '@/lib/utils/format';
import { matchScoreConfidenceShortLabel } from '@/lib/utils/match-score-confidence';
import { PdfView } from '@/components/app/pdf-view';
import { buildCvPdfFilename } from '@/lib/utils/cv-pdf-filename';
import {
  analysisPhaseAffinageDiffersFromSnapshotForCurrentQuestions,
  analysisPhaseAnswersOnly,
  buildMissionPositionHeadline,
  extractRecruiterEntriesFromParsed,
  hasUsableJobAnalysisForPositioning,
  mergePositioningAnswersForPersistence,
  parsePositioningAnswers,
  removeEntryFromAnalysisRecruiterSnapshot,
} from '@/lib/services/positioning.service';
import {
  formatPositioningAnalysisModelsLabel,
  parsePositioningAnalysisModelsSnapshot,
} from '@/lib/types/positioning-analysis-models';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Trash2 } from 'lucide-react';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { PageHeader } from '@/components/app/page-header';
import { cvFileNameOf } from './components/skill-point';
import { PdfPreview } from '@/app/(app)/review/components/PdfPreview';
import { JobInput } from './components/JobInput';
import { AnalysisView } from './components/AnalysisView';
import { Panel } from '@/components/app/panel';
import { RubricSolidityBand } from '@/components/missions/rubric-solidity-band';
import { assessRubricSolidity, clientQuestions } from '@/lib/services/rubric-solidity';
import { PositioningAnalysisHistoryPanel } from './components/PositioningAnalysisHistoryPanel';
import { WorkflowStatusPanel } from './components/WorkflowStatusPanel';
import { QuestionsPanel } from './components/QuestionsPanel';
import { EmailsGenerationStep } from './components/EmailsGenerationStep';
import { CvGenerationStep } from './components/CvGenerationStep';
import { MatchingReadout } from './components/MatchingReadout';
import { PositioningStepper, type PositioningStep } from './components/PositioningStepper';
import { countStrongSkills } from './components/matching-readout';

/** Sous-ensemble relu après invalidation pour décider du toast. */
type PersistedPositioningState = PositioningWorkflowDiagnostics & {
  status?: string | null;
};

const STEP_DESCRIPTION: Record<PositioningStep, string> = {
  1: 'Analyse du matching',
  2: 'E-mails à relire',
  3: 'CV retravaillé à exporter',
};
export default function PositioningWizardPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { orgId } = useAuth();
  const candidateId = params?.id as string;
  const positioningIdParam = params?.positioningId as string;

  const store = usePositioningStore();
  const {
    jobDescription,
    analysis,
    tailoredCv,
    email,
    emailFirstContact,
    emailBulletPoints,
    candidateEmail,
    currentStep,
    pdfBlobUrl,
    isPdfLoading,
    originalPdfBlobUrl,
    setPositioningId,
    setJobDescription,
    setAnalysis,
    setTailoredCv,
    setEmail,
    setEmailFirstContact,
    setEmailBulletPoints,
    setCandidateEmail,
    setCurrentStep,
    setOriginalPdfBlobUrl,
    setPdfBlobUrl,
    pdfPageCount,
    setPdfPageCount,
    setIsPdfLoading,
    reset,
    recruiterAnswerEntries,
    setRecruiterAnswerEntries,
    appendRecruiterAnswer,
    removeRecruiterAnswerEntry,
    restoreRecruiterAnswerEntry,
  } = store;

  const setTemplateConfig = useTemplateStore((s) => s.setTemplateConfig);

  const { data: positioningData } = usePositioning(positioningIdParam);
  const { data: candidateData } = useCandidate(candidateId);
  const cvFileName = cvFileNameOf(candidateData?.original_file_url);

  const isServerAnalyzing = positioningData?.status === 'analyzing';
  const isServerGenerating = positioningData?.status === 'generating';

  const missionRecord = positioningData?.missions as
    | { title?: string | null; company?: string | null; job_analysis?: unknown }
    | null
    | undefined;

  const missionHeadlineForUi =
    positioningData?.mission_id && missionRecord
      ? buildMissionPositionHeadline(missionRecord) ?? 'Mission liée'
      : null;

  const usesStructuredMissionAnalysis = hasUsableJobAnalysisForPositioning(
    missionRecord?.job_analysis ?? null,
  );

  const canRunPositioningAnalysis = useMemo(
    () =>
      jobDescription.trim().length > 0 || usesStructuredMissionAnalysis,
    [jobDescription, usesStructuredMissionAnalysis],
  );

  const mergedPhaseAnswersForCompare = useMemo(() => {
    return mergePositioningAnswersForPersistence({
      baseAnswers: parsePositioningAnswers(positioningData?.answers),
      recruiterAnswerEntries,
    });
  }, [positioningData?.answers, recruiterAnswerEntries]);

  const recruiterDraftsDifferFromSnapshot = useMemo(() => {
    const raw = (positioningData as { analysis_recruiter_answers?: unknown } | undefined)
      ?.analysis_recruiter_answers;
    if (raw == null) return false;
    return analysisPhaseAffinageDiffersFromSnapshotForCurrentQuestions({
      snapshot: parsePositioningAnswers(raw),
      mergedPhaseAnswers: mergedPhaseAnswersForCompare,
      analysis,
    });
  }, [positioningData, mergedPhaseAnswersForCompare, analysis]);

  /** Le dernier calcul a-t-il gardé trace des notes qu'il a prises en compte ? */
  const hasAnalysisRecruiterSnapshot =
    (positioningData as { analysis_recruiter_answers?: unknown } | undefined)?.analysis_recruiter_answers !=
    null;

  const analysisSnapshotRecruiterEntries = useMemo(() => {
    const raw = (positioningData as { analysis_recruiter_answers?: unknown } | undefined)
      ?.analysis_recruiter_answers;
    return extractRecruiterEntriesFromParsed(
      analysisPhaseAnswersOnly(parsePositioningAnswers(raw)),
    );
  }, [positioningData]);

  const analysisModelsSnapshot = useMemo(() => {
    const raw = (positioningData as { ai_analysis_models?: unknown } | undefined)?.ai_analysis_models;
    return parsePositioningAnalysisModelsSnapshot(raw) ?? null;
  }, [positioningData]);

  const analysisModelsSummaryLabel = useMemo(
    () => formatPositioningAnalysisModelsLabel(analysisModelsSnapshot ?? undefined),
    [analysisModelsSnapshot],
  );

  const generationModelsSnapshot = useMemo(() => {
    const raw = (positioningData as { ai_generation_models?: unknown } | undefined)?.ai_generation_models;
    return parsePositioningAnalysisModelsSnapshot(raw) ?? null;
  }, [positioningData]);

  const updatePositioning = useUpdatePositioning();
  const deletePositioningMutation = useDeletePositioning();

  const handleRemoveRecruiterAnswerEntry = useCallback(
    (key: string, entryId: string) => {
      removeRecruiterAnswerEntry(key, entryId);
      const raw = (positioningData as { analysis_recruiter_answers?: unknown } | undefined)
        ?.analysis_recruiter_answers;
      const nextSnap = removeEntryFromAnalysisRecruiterSnapshot(raw, key, entryId);
      if (nextSnap !== null && positioningIdParam) {
        updatePositioning.mutate({
          id: positioningIdParam,
          analysis_recruiter_answers: nextSnap,
        });
      }
    },
    [removeRecruiterAnswerEntry, positioningData, positioningIdParam, updatePositioning],
  );
  const exportPositioning = useExportPositioning();
  const cancelWorkflow = useCancelWorkflow();

  // ─── Registre : corrections des verdicts par le recruteur (phase 16) ───────
  // La correction s'applique tout de suite à l'écran (store) et s'enregistre dans l'analyse
  // après une courte pause : plusieurs corrections de suite ne font qu'une écriture.
  const savePositioning = updatePositioning.mutate;
  const pendingAnalysisSave = useRef<{ timer: number; analysis: Partial<PositioningAnalysis> } | null>(null);
  const flushAnalysisSave = useCallback(() => {
    const pending = pendingAnalysisSave.current;
    if (!pending) return;
    window.clearTimeout(pending.timer);
    pendingAnalysisSave.current = null;
    if (positioningIdParam) savePositioning({ id: positioningIdParam, analysis: pending.analysis });
  }, [positioningIdParam, savePositioning]);
  useEffect(() => flushAnalysisSave, [flushAnalysisSave]);

  const applyRubricCorrection = useCallback(
    (correct: (rubric: NonNullable<PositioningAnalysis['rubric']>) => NonNullable<PositioningAnalysis['rubric']>) => {
      const current = usePositioningStore.getState().analysis;
      if (!current?.rubric || current.rubric.method !== 'rubric') return;
      const rubric = correct(current.rubric);
      const next = { ...current, rubric, matchScore: rubric.score ?? current.matchScore };
      setAnalysis(next);
      if (pendingAnalysisSave.current) window.clearTimeout(pendingAnalysisSave.current.timer);
      pendingAnalysisSave.current = { analysis: next, timer: window.setTimeout(flushAnalysisSave, 400) };
    },
    [setAnalysis, flushAnalysisSave],
  );
  const handleRecruiterVerdict = useCallback(
    (keyPointId: string, state: CriterionState) =>
      applyRubricCorrection((rubric) => applyRecruiterVerdict(rubric, keyPointId, state)),
    [applyRubricCorrection],
  );
  const handleResetRecruiterVerdicts = useCallback(
    () => applyRubricCorrection(resetRecruiterVerdicts),
    [applyRubricCorrection],
  );

  const [isLoaded, setIsLoaded] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const refreshMissionCards = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: queryKeys.missions.all(orgId ?? '') });
  }, [queryClient, orgId]);

  // Workflow streams
  const {
    object: analysisObject,
    streamMeta: analysisStreamMeta,
    submit: submitAnalysis,
    isLoading: isAnalysisLoading,
    error: analysisError,
    errorStepKey: analysisErrorStepKey,
    stop: stopAnalysis,
    activeRunId: analysisStreamRunId,
  } = useWorkflowStream<PositioningAnalysis, PositioningAnalysisStreamMeta>({
    api: '/api/positioning/analyze',
    runId: positioningData?.workflow_run_id,
    runStatus: positioningData?.status,
    activeStatuses: ['analyzing'],
    onFinish: async () => {
      const oid = orgId ?? '';
      // La fermeture du flux ne prouve rien : on attend l'état réellement persisté.
      await queryClient.invalidateQueries({
        queryKey: queryKeys.positionings.detail(oid, positioningIdParam),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.positionings.analysisHistory(oid, positioningIdParam),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.positionings.list(oid) });
      queryClient.invalidateQueries({ queryKey: queryKeys.candidates.detail(oid, candidateId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all(oid) });

      const fresh = queryClient.getQueryData<PersistedPositioningState>(
        queryKeys.positionings.detail(oid, positioningIdParam),
      );
      const outcome = resolveWorkflowOutcome({
        status: fresh?.status,
        successStatuses: POSITIONING_ANALYSIS_SUCCESS_STATUSES,
        lastError: fresh?.workflow_last_error ?? null,
      });
      if (outcome.kind === 'success') toast.success('Analyse terminée avec succès');
      else if (outcome.kind === 'error') toast.error(outcome.message, { duration: 8000 });
    },
  });

  const {
    object: generateObject,
    streamMeta: generateStreamMeta,
    submit: submitGenerate,
    isLoading: isGenerateLoading,
    error: generateError,
    errorStepKey: generateErrorStepKey,
    stop: stopGenerate,
    activeRunId: generateStreamRunId,
  } = useWorkflowStream<PositioningOutput, PositioningGenerateStreamMeta>({
    api: '/api/positioning/generate',
    runId: positioningData?.workflow_run_id,
    runStatus: positioningData?.status,
    activeStatuses: ['generating'],
    onFinish: async () => {
      const oid = orgId ?? '';
      await queryClient.invalidateQueries({
        queryKey: queryKeys.positionings.detail(oid, positioningIdParam),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.positionings.list(oid) });
      queryClient.invalidateQueries({ queryKey: queryKeys.candidates.detail(oid, candidateId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all(oid) });

      const fresh = queryClient.getQueryData<PersistedPositioningState>(
        queryKeys.positionings.detail(oid, positioningIdParam),
      );
      const outcome = resolveWorkflowOutcome({
        status: fresh?.status,
        successStatuses: POSITIONING_GENERATE_SUCCESS_STATUSES,
        lastError: fresh?.workflow_last_error ?? null,
      });
      if (outcome.kind === 'success') toast.success('Génération terminée avec succès');
      else if (outcome.kind === 'error') toast.error(outcome.message, { duration: 8000 });
    },
  });

  const analysisBusy = isServerAnalyzing || isAnalysisLoading;
  const genBusy = isServerGenerating || isGenerateLoading;

  const persistedPositioningWorkflowError =
    (positioningData as PositioningWorkflowDiagnostics | undefined)?.workflow_last_error ?? null;

  useEffect(() => {
    if (!analysisError) return;
    const key = analysisErrorStepKey ?? persistedPositioningWorkflowError?.stepKey;
    const label = key ? getFrenchStepShortLabel('positioningAnalysis', key) : 'Analyse de matching';
    toast.error(`${label} : échec. Réessayez ou contactez le support.`, { duration: 8000 });
  }, [analysisError, analysisErrorStepKey, persistedPositioningWorkflowError?.stepKey]);

  useEffect(() => {
    if (!generateError) return;
    const key = generateErrorStepKey ?? persistedPositioningWorkflowError?.stepKey;
    const gm = generateStreamMeta?.generateMode ?? 'all';
    const label = key ? getFrenchStepShortLabel('positioningGenerate', key, gm) : 'Génération';
    toast.error(`${label} : échec. Réessayez ou contactez le support.`, { duration: 8000 });
  }, [
    generateError,
    generateErrorStepKey,
    persistedPositioningWorkflowError?.stepKey,
    generateStreamMeta?.generateMode,
  ]);

  const analysisWorkflowRows = useMemo(
    () =>
      computePositioningAnalysisStepStates({
        streamMeta: analysisStreamMeta,
        partialData: analysisObject ?? analysis ?? null,
        isStreaming: isAnalysisLoading,
        errorStepKey: analysisErrorStepKey,
        persistedError: persistedPositioningWorkflowError,
        workflowFailed: positioningData?.status === 'error',
        workflowRunActive: isServerAnalyzing,
      }),
    [
      analysisStreamMeta,
      analysisObject,
      analysis,
      isAnalysisLoading,
      analysisErrorStepKey,
      persistedPositioningWorkflowError,
      positioningData?.status,
      isServerAnalyzing,
    ],
  );

  const analysisWorkflowSummary = useMemo(
    () => formatStepSummaryLine('positioningAnalysis', analysisWorkflowRows),
    [analysisWorkflowRows],
  );

  const generatePartialMerged = useMemo(
    () =>
      ({
        tailoredCv: generateObject?.tailoredCv ?? tailoredCv,
        email: generateObject?.email ?? email,
        emailFirstContact: generateObject?.emailFirstContact ?? emailFirstContact,
        emailBulletPoints: generateObject?.emailBulletPoints ?? emailBulletPoints,
        candidateEmail: generateObject?.candidateEmail ?? candidateEmail,
      }) as Partial<PositioningOutput>,
    [
      generateObject,
      tailoredCv,
      email,
      emailFirstContact,
      emailBulletPoints,
      candidateEmail,
    ],
  );

  const generateWorkflowRows = useMemo(
    () =>
      computePositioningGenerateStepStates({
        streamMeta: generateStreamMeta,
        partialData: generatePartialMerged,
        generateMode: generateStreamMeta?.generateMode ?? 'all',
        isStreaming: isGenerateLoading,
        errorStepKey: generateErrorStepKey,
        persistedError: persistedPositioningWorkflowError,
        workflowFailed: positioningData?.status === 'error',
        workflowRunActive: positioningData?.status === 'generating',
      }),
    [
      generateStreamMeta,
      generatePartialMerged,
      isGenerateLoading,
      generateErrorStepKey,
      persistedPositioningWorkflowError,
      positioningData?.status,
    ],
  );

  const generateWorkflowSummary = useMemo(
    () =>
      formatStepSummaryLine(
        'positioningGenerate',
        generateWorkflowRows,
        generateStreamMeta?.generateMode ?? 'all',
      ),
    [generateWorkflowRows, generateStreamMeta?.generateMode],
  );

  const prevPositioningIdRef = useRef(positioningIdParam);
  useEffect(() => {
    if (prevPositioningIdRef.current !== positioningIdParam) {
      prevPositioningIdRef.current = positioningIdParam;
      reset();
    }
  }, [positioningIdParam, reset]);

  // Derive time tracking from server data (no useState + layout effect sync)
  const aiAnalysisDurationMs = positioningData?.ai_analysis_duration_ms ?? null;
  const aiGenerationDurationMs = positioningData?.ai_generation_duration_ms ?? null;
  const userTimeSeconds = positioningData?.user_time_seconds ?? null;

  const { save: debouncedSave, prime: primeAutoSave } = useAutoSave(positioningIdParam);

  /** Gabarit toujours celui par défaut de l’org (pas de choix par candidat). */
  const pdfTemplateId = candidateData?.id !== undefined ? null : undefined;

  usePdfPreview({
    data: tailoredCv,
    setPdfBlobUrl,
    setIsPdfLoading,
    setPdfPageCount,
    templateId: pdfTemplateId,
  });

  useSessionTimer({
    endpoint: `/api/positioning/${positioningIdParam}/time`,
    enabled: isLoaded && !analysisBusy && !genBusy,
  });

  // Gabarit de l'org : demandé dès l'arrivée sur la page, sans attendre positionnement et candidat.
  useEffect(() => {
    let cancelled = false;
    setTemplateConfig(null);
    void fetchTemplateConfig(null).then((config) => {
      if (!cancelled) setTemplateConfig(config);
    });
    return () => {
      cancelled = true;
    };
  }, [positioningIdParam, setTemplateConfig]);

  // Track the last positioning id we initialized for
  const initializedForId = useRef<string | null>(null);

  // Load positioning from DB via React Query
  useLayoutEffect(() => {
    if (!positioningData || !candidateData) return;

    const isNewPositioning = initializedForId.current !== positioningData.id;

    if (isNewPositioning) {
      initializedForId.current = positioningData.id;
      setPositioningId(positioningIdParam);

      // Aperçu du CV d'origine : gabarit par défaut lu côté serveur (templateId null),
      // donc lancé dès que le candidat est là, sans attendre /api/template-config.
      if (candidateData.extracted_data) {
        fetch('/api/pdf-preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            data: candidateData.extracted_data,
            templateId: null,
          }),
        })
          .then((res) => res.blob())
          .then((blob) => {
            const url = URL.createObjectURL(blob);
            setOriginalPdfBlobUrl(url);
          })
          .catch(console.error);
      }
    }

    // Don't reset while we're actively streaming ou relance d'analyse (évite de réinjecter l'ancienne analyse depuis le cache)
    if (isAnalysisLoading || isGenerateLoading || isServerAnalyzing) {
      // useWorkflowStream met isGenerateLoading / isAnalysisLoading à true (POST ou reconnexion) avant que ce bloc ne tourne :
      // sans setIsLoaded, on reste sur l'écran plein « Chargement » au lieu du wizard (blocs step 1 / 2 en loading).
      if (isNewPositioning) {
        setCurrentStep(1);
      }
      setIsLoaded(true);
      return;
    }

    const data = positioningData;

    setJobDescription(data.job_description ?? '');

    // In-progress operations — reconnection is handled by useWorkflowStream
    if (data.status === 'analyzing' || data.status === 'generating') {
      if (isNewPositioning) {
        setCurrentStep(1);
      }
      setIsLoaded(true);
      return;
    }

    if (data.tailored_cv) setTailoredCv(data.tailored_cv);
    if (data.email) setEmail(data.email);
    if (data.email_first_contact) setEmailFirstContact(data.email_first_contact);
    if (data.email_bullet_points) setEmailBulletPoints(data.email_bullet_points);
    if (data.candidate_email) setCandidateEmail(data.candidate_email);

    const parsedAnswers = parsePositioningAnswers(data.answers);
    const loadedRecruiterEntries = extractRecruiterEntriesFromParsed(parsedAnswers);
    setRecruiterAnswerEntries(loadedRecruiterEntries);

    // Valeurs venues de la base : déjà enregistrées. Les effets d'autosave qui
    // suivent le chargement ne renvoient donc rien (plus de PATCH à l'ouverture).
    primeAutoSave({
      answers: mergePositioningAnswersForPersistence({
        baseAnswers: parsedAnswers,
        recruiterAnswerEntries: loadedRecruiterEntries,
      }),
      job_description: data.job_description ?? '',
      tailored_cv: data.tailored_cv ?? null,
      email: data.email ?? null,
      email_first_contact: data.email_first_contact ?? null,
      email_bullet_points: data.email_bullet_points ?? null,
      candidate_email: data.candidate_email ?? null,
    });

    if (data.analysis) {
      const restored = { ...data.analysis };
      if (restored.candidateQuestions) {
        restored.candidateQuestions = restored.candidateQuestions.map(
          (q: { question: string; context: string; answer?: string }) => ({
            ...q,
            answer: '',
          }),
        );
      }
      if (restored.clientQuestions) {
        restored.clientQuestions = restored.clientQuestions.map(
          (q: { question: string; context: string; answer?: string }) => ({
            ...q,
            answer: '',
          }),
        );
      }
      setAnalysis(restored);
    }

    // Étape par défaut : (1) tant que l’utilisateur n’a pas choisi une autre étape (clic indicateur ou « suite »).
    if (isNewPositioning) {
      setCurrentStep(1);
    }

    setIsLoaded(true);
  // Dépendances ciblées : inclure isAnalyzing / statut analyzing pour ne pas réécraser l’état pendant un « Relancer ».
  // eslint-disable-next-line react-hooks/exhaustive-deps -- éviter de dépendre de tout `positioningData` / `candidateData` (risque de resets)
  }, [
    positioningData?.id,
    positioningData?.status,
    positioningData?.analysis,
    positioningData?.job_description,
    positioningData?.tailored_cv,
    positioningData?.email,
    positioningData?.email_first_contact,
    positioningData?.email_bullet_points,
    positioningData?.candidate_email,
    positioningData?.answers,
    candidateData?.id,
    isAnalysisLoading,
    isGenerateLoading,
    isServerAnalyzing,
    setPositioningId,
    setTemplateConfig,
    setJobDescription,
    setCurrentStep,
    setAnalysis,
    setTailoredCv,
    setEmail,
    setEmailFirstContact,
    setEmailBulletPoints,
    setCandidateEmail,
    setRecruiterAnswerEntries,
    setIsLoaded,
    primeAutoSave,
    positioningIdParam,
    candidateData?.extracted_data,
  ]);

  // Analyse : démarrage côté API à la création du positionnement ; ici uniquement reconnexion (useWorkflowStream)
  // ou relance manuelle (handleReAnalyze). Pas de submitAnalysis depuis un effet de montage.

  // Sync streaming analysis to store
  useLayoutEffect(() => {
    if (analysisObject) {
      setAnalysis(analysisObject as Partial<PositioningAnalysis>);
    }
  }, [analysisObject, setAnalysis]);

  // Sync streaming generation to store
  useLayoutEffect(() => {
    if (generateObject) {
      const obj = generateObject as Partial<PositioningOutput>;
      if (obj.tailoredCv) setTailoredCv(obj.tailoredCv as Partial<ExtractedCV>);
      if (obj.email) setEmail(obj.email);
      if (obj.emailFirstContact) setEmailFirstContact(obj.emailFirstContact);
      if (obj.emailBulletPoints) setEmailBulletPoints(obj.emailBulletPoints);
      if (obj.candidateEmail) setCandidateEmail(obj.candidateEmail);
    }
  }, [
    generateObject,
    setTailoredCv,
    setEmail,
    setEmailFirstContact,
    setEmailBulletPoints,
    setCandidateEmail,
  ]);

  // Persist answers (affinage analyse) — ne pas mélanger avec l’édition du CV
  useLayoutEffect(() => {
    if (!isLoaded) return;
    const answers = mergePositioningAnswersForPersistence({
      baseAnswers: parsePositioningAnswers(positioningData?.answers),
      recruiterAnswerEntries,
    });
    debouncedSave({ answers });
  }, [isLoaded, recruiterAnswerEntries, positioningData?.answers, debouncedSave]);

  // Brouillon : persister la fiche (collage / import fichier) avant analyse ou refresh
  useLayoutEffect(() => {
    if (!isLoaded) return;
    if (positioningData?.status !== 'draft') return;
    if (analysisBusy || genBusy) return;
    debouncedSave({ job_description: jobDescription });
  }, [
    isLoaded,
    jobDescription,
    positioningData?.status,
    analysisBusy,
    genBusy,
    debouncedSave,
  ]);

  // Persist tailoredCv edits to DB (debounced)
  useLayoutEffect(() => {
    if (!isLoaded || !tailoredCv || genBusy) return;
    debouncedSave({ tailored_cv: tailoredCv });
  }, [isLoaded, tailoredCv, genBusy, debouncedSave]);

  // Persist email edits to DB (debounced)
  useLayoutEffect(() => {
    if (!isLoaded || !email || genBusy) return;
    debouncedSave({ email });
  }, [isLoaded, email, genBusy, debouncedSave]);

  // Persist emailFirstContact edits to DB (debounced)
  useLayoutEffect(() => {
    if (!isLoaded || !emailFirstContact || genBusy) return;
    debouncedSave({ email_first_contact: emailFirstContact });
  }, [isLoaded, emailFirstContact, genBusy, debouncedSave]);

  // Persist emailBulletPoints edits to DB (debounced)
  useLayoutEffect(() => {
    if (!isLoaded || !emailBulletPoints || genBusy) return;
    debouncedSave({ email_bullet_points: emailBulletPoints });
  }, [isLoaded, emailBulletPoints, genBusy, debouncedSave]);

  // Persist candidate email edits to DB (debounced)
  useLayoutEffect(() => {
    if (!isLoaded || !candidateEmail || genBusy) return;
    debouncedSave({ candidate_email: candidateEmail });
  }, [isLoaded, candidateEmail, genBusy, debouncedSave]);

  // Reset store on unmount
  useLayoutEffect(() => {
    return () => reset();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleReAnalyze = useCallback(() => {
    if (!canRunPositioningAnalysis) return;

    const st = usePositioningStore.getState();
    const mergedAnswers = mergePositioningAnswersForPersistence({
      baseAnswers: parsePositioningAnswers(positioningData?.answers),
      recruiterAnswerEntries: st.recruiterAnswerEntries,
    });

    updatePositioning.mutate(
      {
        id: positioningIdParam,
        job_description: jobDescription,
        analysis: null,
        archiveAnalysisBeforeClear: true,
        answers: mergedAnswers,
      },
      {
        onSuccess: () => {
          setCurrentStep(1);
          setAnalysis(null);
          submitAnalysis({ positioningId: positioningIdParam, answers: mergedAnswers });
          refreshMissionCards();
        },
      }
    );
  }, [
    canRunPositioningAnalysis,
    jobDescription,
    positioningData?.answers,
    positioningIdParam,
    updatePositioning,
    setCurrentStep,
    setAnalysis,
    submitAnalysis,
    refreshMissionCards,
  ]);

  const handleGenerateCv = useCallback(() => {
    if (!positioningIdParam || !analysis) return;
    if (genBusy) return;
    if (positioningData?.status === 'generating') return;
    if (updatePositioning.isPending) return;

    const st = usePositioningStore.getState();
    const answers = mergePositioningAnswersForPersistence({
      baseAnswers: parsePositioningAnswers(positioningData?.answers),
      recruiterAnswerEntries: st.recruiterAnswerEntries,
    });

    updatePositioning.mutate(
      { id: positioningIdParam, answers },
      {
        onSuccess: () => {
          setTailoredCv(null);
          submitGenerate({ positioningId: positioningIdParam, answers, generateMode: 'cv' });
          refreshMissionCards();
        },
      }
    );
  }, [
    positioningIdParam,
    analysis,
    positioningData?.answers,
    updatePositioning,
    setTailoredCv,
    submitGenerate,
    refreshMissionCards,
    genBusy,
    positioningData?.status,
  ]);

  const handleGenerateEmails = useCallback(() => {
    if (!positioningIdParam || !analysis) return;
    if (genBusy) return;
    if (positioningData?.status === 'generating') return;
    if (updatePositioning.isPending) return;

    const st = usePositioningStore.getState();
    const answers = mergePositioningAnswersForPersistence({
      baseAnswers: parsePositioningAnswers(positioningData?.answers),
      recruiterAnswerEntries: st.recruiterAnswerEntries,
    });

    updatePositioning.mutate(
      { id: positioningIdParam, answers },
      {
        onSuccess: () => {
          setEmail(null);
          setEmailFirstContact(null);
          setEmailBulletPoints(null);
          setCandidateEmail(null);
          submitGenerate({ positioningId: positioningIdParam, answers, generateMode: 'emails' });
          refreshMissionCards();
        },
      }
    );
  }, [
    positioningIdParam,
    analysis,
    positioningData?.answers,
    updatePositioning,
    setEmail,
    setEmailFirstContact,
    setEmailBulletPoints,
    setCandidateEmail,
    submitGenerate,
    refreshMissionCards,
    genBusy,
    positioningData?.status,
  ]);

  const candidateDisplayName = useMemo(() => {
    const pi = (candidateData?.extracted_data as ExtractedCV | null | undefined)?.personalInfo;
    if (!pi) return null;
    const name = [pi.firstName, pi.lastName].filter(Boolean).join(' ').trim();
    return name || null;
  }, [candidateData?.extracted_data]);

  const handleExport = useCallback(() => {
    if (!positioningIdParam || !tailoredCv) return;
    exportPositioning.mutate({ id: positioningIdParam, tailoredCv, email, candidateEmail }, {
      onSuccess: (data) => {
        if (data.fileUrl) {
          const a = document.createElement('a');
          a.href = data.fileUrl;
          a.download = buildCvPdfFilename(candidateDisplayName ?? undefined);
          a.target = '_blank';
          a.click();
        }
      },
    });
  }, [positioningIdParam, tailoredCv, email, candidateEmail, exportPositioning, candidateDisplayName]);

  const positioningCancelRunId =
    positioningData?.workflow_run_id ??
    (genBusy ? generateStreamRunId : analysisStreamRunId) ??
    null;

  const handleCancelWorkflow = useCallback(() => {
    const runId = positioningCancelRunId;
    if (!runId) return;
    const isAnalyzingNow = analysisBusy;
    if (isAnalyzingNow) {
      stopAnalysis();
    } else {
      stopGenerate();
    }
    cancelWorkflow.mutate({
      runId,
      table: 'positionings',
      recordId: positioningIdParam,
      resetStatus: isAnalyzingNow ? 'draft' : 'analyzed',
    });
  }, [
    positioningCancelRunId,
    positioningIdParam,
    analysisBusy,
    stopAnalysis,
    stopGenerate,
    cancelWorkflow,
  ]);

  const positioningMissionId =
    (positioningData as { mission_id?: string | null } | undefined)?.mission_id ?? undefined;

  const handleDeletePositioning = useCallback(() => {
    if (analysisBusy) stopAnalysis();
    if (genBusy) stopGenerate();
    deletePositioningMutation.mutate(
      {
        id: positioningIdParam,
        candidateId,
        missionId: positioningMissionId ?? undefined,
      },
      {
        onSuccess: () => {
          reset();
          toast.success('Positionnement supprimé');
          router.push(`/review/${candidateId}`);
        },
        onError: () => {
          toast.error('Impossible de supprimer le positionnement');
        },
      },
    );
  }, [
    analysisBusy,
    genBusy,
    stopAnalysis,
    stopGenerate,
    deletePositioningMutation,
    positioningIdParam,
    candidateId,
    positioningMissionId,
    reset,
    router,
  ]);

  // Navigation
  const isStreaming = analysisBusy || genBusy;
  // Un score de 0 (aucune preuve retrouvée) est une analyse terminée, pas une analyse en attente.
  const analysisComplete = typeof analysis?.matchScore === 'number' && !analysisBusy;
  /** Le score est calculé sur le barème : les critères se lisent dans le Registre, en pleine largeur. */
  const registerMode = analysisComplete && analysis?.rubric?.method === 'rubric';
  // Les points clés du Registre : le niveau d'expertise attendu en tête, puis ceux du barème.
  const missionKeyPoints = useMemo(() => {
    const jobAnalysis = missionRecord?.job_analysis as Partial<JobPostingAnalysis> | null | undefined;
    return Array.isArray(jobAnalysis?.keyPoints) ? scoringKeyPoints(jobAnalysis) : null;
  }, [missionRecord?.job_analysis]);

  // Solidité du barème de la mission : rappelée dans le Registre quand elle n'est pas « solide ».
  const rubricNotice = useMemo(() => {
    const jobAnalysis = missionRecord?.job_analysis as Partial<JobPostingAnalysis> | null | undefined;
    const solidity = assessRubricSolidity({ jobAnalysis, jobDescription: positioningData?.job_description });
    if (!solidity || solidity.level === 'solid') return null;
    return (
      <Panel>
        <RubricSolidityBand
          solidity={solidity}
          questions={clientQuestions(jobAnalysis, solidity)}
          mission={{ title: missionRecord?.title, company: missionRecord?.company }}
          missionHref={positioningMissionId ? `/positions/${positioningMissionId}` : null}
        />
      </Panel>
    );
  }, [missionRecord, positioningData?.job_description, positioningMissionId]);

  /** Relance échouée : analyse vidée + statut `error` — sans cet état, retour muet au formulaire. */
  const analysisFailure = resolvePositioningAnalysisFailure({
    status: positioningData?.status,
    busy: analysisBusy,
    hasCompleteAnalysis: analysisComplete,
    lastError: persistedPositioningWorkflowError,
  });


  const [isImportingFile, setIsImportingFile] = useState(false);

  const hasEmails = !!email || !!emailFirstContact || !!emailBulletPoints || !!candidateEmail;
  const generationFailed =
    positioningData?.status === 'error' && !analysisFailure && !!persistedPositioningWorkflowError;

  const stepDisabledReason = useCallback(
    (step: PositioningStep): string | null => {
      if (isStreaming) {
        return analysisBusy ? 'Une analyse est en cours.' : 'Une génération est en cours.';
      }
      if (step === 1) return null;
      return analysisComplete ? null : 'Terminez d’abord l’analyse du matching.';
    },
    [isStreaming, analysisBusy, analysisComplete],
  );

  const goToStep = useCallback(
    (step: PositioningStep) => {
      if (stepDisabledReason(step)) return;
      setCurrentStep(step);
    },
    [stepDisabledReason, setCurrentStep],
  );

  /** La primaire de l'en-tête : une seule, qui change avec l'étape et l'avancement. */
  const primaryAction = useMemo((): {
    label: string;
    onClick: () => void;
    disabledReason: string | null;
    pending?: boolean;
  } => {
    if (analysisBusy) {
      return { label: 'Analyser le matching', onClick: () => {}, disabledReason: 'Une analyse est déjà en cours.' };
    }
    if (genBusy) {
      return { label: 'Générer', onClick: () => {}, disabledReason: 'Une génération est déjà en cours.' };
    }
    if (currentStep === 1) {
      if (analysisComplete) {
        return { label: 'Rédiger les e-mails', onClick: () => setCurrentStep(2), disabledReason: null };
      }
      return {
        label: positioningData?.status === 'error' ? 'Relancer l’analyse' : 'Analyser le matching',
        onClick: handleReAnalyze,
        disabledReason: !canRunPositioningAnalysis
          ? 'Saisissez ou importez une fiche de poste.'
          : isImportingFile
            ? 'Import du fichier en cours.'
            : updatePositioning.isPending
              ? 'Enregistrement en cours.'
              : null,
        pending: updatePositioning.isPending,
      };
    }
    if (currentStep === 2) {
      if (hasEmails) {
        return { label: 'Retravailler le CV', onClick: () => setCurrentStep(3), disabledReason: null };
      }
      return {
        label: 'Générer les e-mails',
        onClick: handleGenerateEmails,
        disabledReason: updatePositioning.isPending ? 'Enregistrement en cours.' : null,
        pending: updatePositioning.isPending,
      };
    }
    if (tailoredCv) {
      return {
        label: 'Exporter le PDF',
        onClick: handleExport,
        disabledReason: exportPositioning.isPending ? 'Export en cours.' : null,
        pending: exportPositioning.isPending,
      };
    }
    return {
      label: 'Générer le CV',
      onClick: handleGenerateCv,
      disabledReason: updatePositioning.isPending ? 'Enregistrement en cours.' : null,
      pending: updatePositioning.isPending,
    };
  }, [
    analysisBusy,
    genBusy,
    currentStep,
    analysisComplete,
    positioningData?.status,
    handleReAnalyze,
    canRunPositioningAnalysis,
    isImportingFile,
    updatePositioning.isPending,
    hasEmails,
    handleGenerateEmails,
    tailoredCv,
    handleExport,
    exportPositioning.isPending,
    handleGenerateCv,
    setCurrentStep,
  ]);

  const scoreMeta = useMemo(() => {
    if (!analysisComplete || analysis?.matchScore == null) return null;
    const parts = [`${analysis.matchScore} / 100`];
    if (analysis.matchScoreConfidence) {
      parts.push(`fiabilité ${matchScoreConfidenceShortLabel(analysis.matchScoreConfidence).toLowerCase()}`);
    }
    const { strong, total } = countStrongSkills(analysis.skillMatches ?? []);
    if (total > 0) {
      parts.push(`${strong} compétence${strong > 1 ? 's' : ''} forte${strong > 1 ? 's' : ''} sur ${total}`);
    }
    return parts.join(' · ');
  }, [analysisComplete, analysis]);

  const totalDurationMs =
    (aiAnalysisDurationMs ?? 0) + (aiGenerationDurationMs ?? 0) + (userTimeSeconds ?? 0) * 1000;

  const pageTitle = candidateDisplayName
    ? missionHeadlineForUi
      ? `${candidateDisplayName} × ${missionHeadlineForUi}`
      : candidateDisplayName
    : missionHeadlineForUi ?? 'Positionnement';

  const downloadFilename = buildCvPdfFilename(candidateDisplayName ?? undefined);

  const handleDownloadTailoredPdf = useCallback(() => {
    if (!pdfBlobUrl) return;
    const a = document.createElement('a');
    a.href = pdfBlobUrl;
    a.download = downloadFilename;
    a.click();
  }, [pdfBlobUrl, downloadFilename]);

  if (!isLoaded) {
    return (
      <div className="flex min-h-full flex-col gap-4 px-6 py-6 text-foreground" aria-busy="true">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-6 w-1/3 animate-none" />
          <Skeleton className="h-4 w-1/4 animate-none" />
        </div>
        <Skeleton className="h-12 w-full animate-none rounded-xl" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="flex flex-col gap-4 lg:col-span-7">
            <Skeleton className="h-40 w-full animate-none rounded-xl" />
            <Skeleton className="h-32 w-full animate-none rounded-xl" />
          </div>
          <Skeleton className="h-48 w-full animate-none rounded-xl lg:col-span-5" />
        </div>
      </div>
    );
  }

  const primaryDisabled = !!primaryAction.disabledReason;
  const primaryButton = (
    <Button type="button" onClick={primaryAction.onClick} disabled={primaryDisabled}>
      {primaryAction.pending ? <Spinner data-icon="inline-start" /> : null}
      {primaryAction.label}
    </Button>
  );

  /** Un seul indicateur par travail : en cours, en échec, ou terminé et replié (durée persistée seulement). */
  const headerStatus = analysisBusy ? (
    <WorkflowStatusPanel
      kind="analysis"
      state="running"
      rows={analysisWorkflowRows}
      summaryLine={analysisWorkflowSummary}
    />
  ) : analysisFailure ? (
    <WorkflowStatusPanel
      kind="analysis"
      state="failed"
      rows={analysisWorkflowRows}
      summaryLine={analysisWorkflowSummary}
      failure={{
        title: 'L’analyse n’a pas abouti',
        message: analysisFailure.message,
        onRetry: handleReAnalyze,
        retryLabel: 'Relancer l’analyse',
        retryDisabled: !canRunPositioningAnalysis || updatePositioning.isPending,
      }}
    />
  ) : genBusy ? (
    <WorkflowStatusPanel
      kind="generation"
      state="running"
      rows={generateWorkflowRows}
      summaryLine={generateWorkflowSummary}
    />
  ) : generationFailed ? (
    <WorkflowStatusPanel
      kind="generation"
      state="failed"
      rows={generateWorkflowRows}
      summaryLine={generateWorkflowSummary}
      failure={{
        title: 'La génération n’a pas abouti',
        message: persistedPositioningWorkflowError?.message ?? 'La génération a échoué.',
        onRetry: generateStreamMeta?.generateMode === 'cv' ? handleGenerateCv : handleGenerateEmails,
        retryLabel: 'Relancer la génération',
        retryDisabled: updatePositioning.isPending,
      }}
    />
  ) : currentStep === 1 && analysisComplete && aiAnalysisDurationMs ? (
    <WorkflowStatusPanel
      kind="analysis"
      state="done"
      rows={analysisWorkflowRows}
      summaryLine={analysisWorkflowSummary}
      durationMs={aiAnalysisDurationMs}
    />
  ) : currentStep !== 1 && (hasEmails || tailoredCv) && aiGenerationDurationMs ? (
    <WorkflowStatusPanel
      kind="generation"
      state="done"
      rows={generateWorkflowRows}
      summaryLine={generateWorkflowSummary}
      durationMs={aiGenerationDurationMs}
    />
  ) : null;

  return (
    <div className="flex min-h-full flex-col text-foreground">
      <div className="flex flex-col gap-4 px-6 py-6">
        <PageHeader
          title={pageTitle}
          description={STEP_DESCRIPTION[currentStep]}
          meta={
            <>
              {scoreMeta ? <span>{scoreMeta}</span> : null}
              {totalDurationMs > 0 ? (
                <>
                  {scoreMeta ? <span aria-hidden> · </span> : null}
                  <Tooltip>
                    <TooltipTrigger
                      render={<span className="cursor-help underline decoration-dotted underline-offset-4" tabIndex={0} />}
                    >
                      {formatDuration(totalDurationMs)}
                    </TooltipTrigger>
                    <TooltipContent side="bottom">
                      <span className="flex flex-col gap-0.5 font-mono tabular-nums">
                        {aiAnalysisDurationMs != null && aiAnalysisDurationMs > 0 ? (
                          <span>Analyse IA {formatDuration(aiAnalysisDurationMs)}</span>
                        ) : null}
                        {aiGenerationDurationMs != null && aiGenerationDurationMs > 0 ? (
                          <span>Génération IA {formatDuration(aiGenerationDurationMs)}</span>
                        ) : null}
                        {userTimeSeconds != null && userTimeSeconds > 0 ? (
                          <span>Édition {formatSeconds(userTimeSeconds)}</span>
                        ) : null}
                      </span>
                    </TooltipContent>
                  </Tooltip>
                </>
              ) : null}
              {scoreMeta || totalDurationMs > 0 ? <span aria-hidden> · </span> : null}
              <Link href={`/review/${candidateId}`} className="underline-offset-4 hover:text-foreground hover:underline">
                Ouvrir le CV
              </Link>
              {positioningData?.mission_id ? (
                <>
                  <span aria-hidden> · </span>
                  <Link
                    href={`/positions/${positioningData.mission_id}`}
                    className="underline-offset-4 hover:text-foreground hover:underline"
                  >
                    Fiche mission
                  </Link>
                </>
              ) : null}
              <span aria-hidden> · </span>
              <span>Enregistrement automatique</span>
            </>
          }
          actions={
            <>
              {isStreaming && positioningCancelRunId ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleCancelWorkflow}
                  disabled={cancelWorkflow.isPending}
                >
                  {cancelWorkflow.isPending ? <Spinner data-icon="inline-start" /> : null}
                  Annuler
                </Button>
              ) : null}
              {primaryDisabled ? (
                <Tooltip>
                  <TooltipTrigger render={<span className="inline-flex" tabIndex={0} />}>
                    {primaryButton}
                  </TooltipTrigger>
                  <TooltipContent side="bottom">{primaryAction.disabledReason}</TooltipContent>
                </Tooltip>
              ) : (
                primaryButton
              )}
              <AlertDialog>
                <Tooltip>
                  <AlertDialogTrigger
                    render={
                      <TooltipTrigger
                        render={
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={deletePositioningMutation.isPending}
                            aria-label="Supprimer ce positionnement"
                            className="text-muted-foreground hover:text-destructive"
                          >
                            {deletePositioningMutation.isPending ? <Spinner /> : <Trash2 />}
                          </Button>
                        }
                      />
                    }
                  />
                  <TooltipContent side="bottom">Supprimer ce positionnement</TooltipContent>
                </Tooltip>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Supprimer ce positionnement ?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Cette action est irréversible. Le dossier de positionnement sera définitivement supprimé ; le CV
                      candidat reste dans la bibliothèque.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Annuler</AlertDialogCancel>
                    <AlertDialogAction
                      variant="danger"
                      onClick={handleDeletePositioning}
                    >
                      Supprimer
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </>
          }
          status={headerStatus}
        />

        <PositioningStepper current={currentStep} onSelect={goToStep} disabledReason={stepDisabledReason} />

        {currentStep === 1 && registerMode && (
          <AnalysisView
            sections="verdict"
            analysis={analysis}
            isAnalyzing={false}
            cvFileName={cvFileName}
            keyPoints={missionKeyPoints}
            sourceCv={(candidateData?.extracted_data as ExtractedCV | null | undefined) ?? null}
            onRecruiterVerdict={handleRecruiterVerdict}
            onResetRecruiterVerdicts={handleResetRecruiterVerdicts}
            matchSheetHref={positioningIdParam ? `/api/positioning/${positioningIdParam}/match-sheet` : null}
            rubricNotice={rubricNotice}
            onReAnalyze={handleReAnalyze}
            reAnalyzeDisabled={!canRunPositioningAnalysis || updatePositioning.isPending}
            analysisSnapshotRecruiterEntries={analysisSnapshotRecruiterEntries}
            onRemoveRecruiterAnswerEntry={handleRemoveRecruiterAnswerEntry}
            recruiterDraftsDifferFromSnapshot={recruiterDraftsDifferFromSnapshot}
            modelsSummaryLabel={analysisModelsSummaryLabel}
            modelsByTask={analysisModelsSnapshot?.byTask}
            aiInfoHistoryHref={`/review/${candidateId}/positioning/${positioningIdParam}`}
            aiInfoHistoryLinkLabel="Positionnement et historique"
          />
        )}

        {currentStep === 1 && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="min-w-0 space-y-4 lg:col-span-7">
              <JobInput
                jobDescription={jobDescription}
                onJobDescriptionChange={setJobDescription}
                isAnalyzing={analysisBusy}
                readOnly={analysisBusy || analysisComplete}
                missionHeadline={missionHeadlineForUi}
                usesStructuredMissionAnalysis={usesStructuredMissionAnalysis}
                onImportingChange={setIsImportingFile}
              />

              {/* Pendant l'analyse : les panneaux de résultats attendent ou disent « En cours ». */}
              {analysisBusy && (
                <AnalysisView
                  analysis={analysis}
                  isAnalyzing={analysisBusy}
                  streamMeta={analysisStreamMeta}
                  analysisSnapshotRecruiterEntries={analysisSnapshotRecruiterEntries}
                  hideRecruiterSnapshot
                  recruiterDraftsDifferFromSnapshot={recruiterDraftsDifferFromSnapshot}
                  modelsSummaryLabel={analysisModelsSummaryLabel}
                  modelsByTask={analysisModelsSnapshot?.byTask}
                  aiInfoHistoryHref={`/review/${candidateId}/positioning/${positioningIdParam}`}
                  aiInfoHistoryLinkLabel="Positionnement et historique"
                  cvFileName={cvFileName}
                />
              )}

              {/* Analyse terminée : Score, Compétences, Expériences, Lacunes, Questions, Historique replié. */}
              {analysisComplete && (
                <>
                  <AnalysisView
                    sections={registerMode ? 'details' : 'all'}
                    analysis={analysis}
                    isAnalyzing={false}
                    cvFileName={cvFileName}
                    onReAnalyze={handleReAnalyze}
                    reAnalyzeDisabled={!canRunPositioningAnalysis || updatePositioning.isPending}
                    analysisSnapshotRecruiterEntries={analysisSnapshotRecruiterEntries}
                    onRemoveRecruiterAnswerEntry={handleRemoveRecruiterAnswerEntry}
                    recruiterDraftsDifferFromSnapshot={recruiterDraftsDifferFromSnapshot}
                    modelsSummaryLabel={analysisModelsSummaryLabel}
                    modelsByTask={analysisModelsSnapshot?.byTask}
                    aiInfoHistoryHref={`/review/${candidateId}/positioning/${positioningIdParam}`}
                    aiInfoHistoryLinkLabel="Positionnement et historique"
                  />
                  <QuestionsPanel
                    analysis={analysis}
                    onReAnalyze={handleReAnalyze}
                    reAnalyzeDisabledReason={
                      !canRunPositioningAnalysis
                        ? 'Ajoutez la fiche de poste pour relancer l’analyse.'
                        : updatePositioning.isPending
                          ? 'Enregistrement en cours…'
                          : null
                    }
                    recruiterAnswerEntries={recruiterAnswerEntries}
                    appendRecruiterAnswer={appendRecruiterAnswer}
                    removeRecruiterAnswerEntry={removeRecruiterAnswerEntry}
                    restoreRecruiterAnswerEntry={restoreRecruiterAnswerEntry}
                    analysisSnapshotRecruiterEntries={
                      hasAnalysisRecruiterSnapshot ? analysisSnapshotRecruiterEntries : null
                    }
                  />
                  {positioningIdParam ? (
                    <PositioningAnalysisHistoryPanel
                      positioningId={positioningIdParam}
                      candidateId={candidateId}
                    />
                  ) : null}
                </>
              )}
            </div>

            {/* Collant sous le py-6 de la page : le défilement est celui du main de la coque. */}
            <div className="min-w-0 lg:sticky lg:top-6 lg:col-span-5 lg:max-h-[calc(100svh-6.5rem)] lg:self-start lg:overflow-y-auto">
              <MatchingReadout analysis={analysis} isAnalyzing={analysisBusy} />
            </div>
          </div>
        )}

        {currentStep === 2 && (
          <EmailsGenerationStep
            isStreaming={genBusy}
            streamMeta={generateStreamMeta}
            onGenerateEmails={handleGenerateEmails}
            positioningStatus={positioningData?.status}
            generationModelsByTask={generationModelsSnapshot?.byTask}
          />
        )}

        {currentStep === 3 && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-7">
              <CvGenerationStep
                isStreaming={genBusy}
                streamMeta={generateStreamMeta}
                onGenerateCv={handleGenerateCv}
                onCompare={() => setFullscreen(true)}
                compareDisabled={!pdfBlobUrl}
                positioningStatus={positioningData?.status}
                generationModelsByTask={generationModelsSnapshot?.byTask}
                sourceCv={(candidateData?.extracted_data as ExtractedCV | null | undefined) ?? null}
              />
            </div>
            <div className="min-w-0 lg:sticky lg:top-6 lg:col-span-5 lg:max-h-[calc(100svh-6.5rem)] lg:self-start lg:overflow-y-auto">
              <PdfPreview
                pdfBlobUrl={pdfBlobUrl}
                isPdfLoading={isPdfLoading}
                pdfPageCount={pdfPageCount}
                downloadFilename={downloadFilename}
                title="Aperçu du CV retravaillé"
                emptyLabel="Le CV retravaillé apparaîtra ici"
              />
            </div>
          </div>
        )}
      </div>

      {/* Comparaison CV extrait / CV retravaillé */}
      <Dialog open={fullscreen} onOpenChange={setFullscreen}>
        <DialogContent
          className="flex h-[92vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-[95vw]"
          showCloseButton={false}
        >
          <div className="flex items-center justify-between border-b border-border px-5 py-3">
            <DialogTitle className="text-sm font-semibold text-foreground">
              Comparaison des CV
            </DialogTitle>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadTailoredPdf}
                disabled={!pdfBlobUrl}
              >
                Télécharger
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setFullscreen(false)}>
                Fermer
              </Button>
            </div>
          </div>

          <div className="flex min-h-0 flex-1 gap-px bg-(--glass-line)">
            {/* Original CV */}
            <div className="flex min-w-0 flex-1 flex-col bg-panel-soft">
              <p className="border-b border-border px-4 py-2 text-xs font-medium text-muted-foreground">
                CV extrait
              </p>
              <div className="min-h-0 flex-1 overflow-auto">
                {originalPdfBlobUrl ? (
                  <PdfView url={originalPdfBlobUrl} title="CV extrait" className="mx-auto max-w-3xl p-4" />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground" aria-busy="true">
                    <Spinner className="size-6" />
                    <p className="text-sm">Préparation du CV extrait…</p>
                  </div>
                )}
              </div>
            </div>

            {/* Tailored CV */}
            <div className="flex min-w-0 flex-1 flex-col bg-panel-soft">
              <p className="flex items-center gap-2 border-b border-border px-4 py-2 text-xs font-medium text-foreground">
                CV retravaillé
                {isPdfLoading ? (
                  <Spinner className="size-3.5 text-muted-foreground" aria-label="Génération du PDF en cours" />
                ) : null}
              </p>
              <div className="min-h-0 flex-1 overflow-auto">
                {pdfBlobUrl ? (
                  <PdfView url={pdfBlobUrl} title="CV retravaillé" className="mx-auto max-w-3xl p-4" />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center text-muted-foreground">
                    <p className="text-sm">Le CV retravaillé apparaîtra ici</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
