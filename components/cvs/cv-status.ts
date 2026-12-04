/**
 * Statuts des CV et des positionnements : libellé français et ton de pastille
 * (`StatusBadge`), partagés par la page `/cvs`, le tableau de bord et tout
 * écran qui liste des candidats. Même statut, même pastille, partout.
 * Fonctions pures, testées dans `cv-status.test.ts`.
 */

import type { StatusTone } from '@/components/app/status-badge';

export interface StatusMeta {
  label: string;
  tone: StatusTone;
  /** Un travail de l'IA est en cours : la pastille respire. */
  pulse: boolean;
}

export const CV_STATUS: Record<string, StatusMeta> = {
  uploaded: { label: 'Importé', tone: 'neutral', pulse: false },
  extracting: { label: 'En extraction', tone: 'info', pulse: true },
  reviewing: { label: 'En relecture', tone: 'warn', pulse: false },
  ready: { label: 'Prêt', tone: 'ok', pulse: false },
  generated: { label: 'Généré', tone: 'ok', pulse: false },
  error: { label: 'Échec', tone: 'err', pulse: false },
};

export const POSITIONING_STATUS: Record<string, StatusMeta> = {
  draft: { label: 'Brouillon', tone: 'neutral', pulse: false },
  analyzing: { label: 'Analyse en cours', tone: 'info', pulse: true },
  analyzed: { label: 'Analysé', tone: 'ok', pulse: false },
  generating: { label: 'Génération en cours', tone: 'info', pulse: true },
  generated: { label: 'Généré', tone: 'ok', pulse: false },
  exported: { label: 'Exporté', tone: 'ok', pulse: false },
  error: { label: 'Échec', tone: 'err', pulse: false },
};

/** Méta d'un statut de CV ; un statut inconnu est traité comme « Importé ». */
export function cvStatus(status: string): StatusMeta {
  return CV_STATUS[status] ?? CV_STATUS.uploaded;
}

/** Méta d'un statut de positionnement ; un statut inconnu est traité comme « Brouillon ». */
export function positioningStatus(status: string): StatusMeta {
  return POSITIONING_STATUS[status] ?? POSITIONING_STATUS.draft;
}

/** Statuts de CV pour lesquels un workflow tourne et peut être annulé. */
export function isCvWorkflowRunning(status: string): boolean {
  return status === 'extracting';
}

/** Statuts de positionnement pour lesquels un workflow tourne et peut être annulé. */
export function isPositioningWorkflowRunning(status: string): boolean {
  return status === 'analyzing' || status === 'generating';
}

/** Statut auquel revient un positionnement dont on annule le workflow (comme dans la barre latérale). */
export function positioningResetStatus(status: string): 'draft' | 'analyzed' {
  return status === 'analyzing' ? 'draft' : 'analyzed';
}

// ─── Piste d'état d'un CV (r31, « des scènes à l'établi ») ───────────────────
/**
 * Les trois étapes nommées qu'un CV traverse, comme la tuile « Suivi » et la
 * fenêtre de suivi de la landing : Extraction → Relecture → Prêt. Chaque
 * statut donne l'état de chaque étape (à venir, en cours, faite, en échec),
 * un libellé, un ton et, quand il y a quelque chose à faire, une indication.
 * Fonction pure, testée dans `cv-status.test.ts`.
 */
export type CvStepState = 'todo' | 'now' | 'done' | 'failed';
export type CvStepKey = 'extraction' | 'review' | 'ready';

export interface CvStep {
  key: CvStepKey;
  label: string;
  state: CvStepState;
}

export interface CvTrack {
  steps: readonly CvStep[];
  /** Le mot de l'étape en cours, celui que l'on lit à côté des points. */
  label: string;
  tone: StatusTone;
  /** Ce qu'il reste à faire, quand quelqu'un doit agir. */
  hint?: string;
}

const STEP_LABELS: Record<CvStepKey, string> = { extraction: 'Extraction', review: 'Relecture', ready: 'Prêt' };

function steps(a: CvStepState, b: CvStepState, c: CvStepState): CvStep[] {
  return [
    { key: 'extraction', label: STEP_LABELS.extraction, state: a },
    { key: 'review', label: STEP_LABELS.review, state: b },
    { key: 'ready', label: STEP_LABELS.ready, state: c },
  ];
}

const CV_TRACK: Record<string, CvTrack> = {
  uploaded: { steps: steps('todo', 'todo', 'todo'), label: 'Importé', tone: 'neutral', hint: 'Extraction à lancer' },
  extracting: { steps: steps('now', 'todo', 'todo'), label: 'Extraction en cours', tone: 'info' },
  reviewing: { steps: steps('done', 'now', 'todo'), label: 'En relecture', tone: 'warn', hint: 'Fiche à relire' },
  ready: { steps: steps('done', 'done', 'done'), label: 'Prêt', tone: 'ok' },
  generated: { steps: steps('done', 'done', 'done'), label: 'Généré', tone: 'ok' },
  error: { steps: steps('failed', 'todo', 'todo'), label: 'Échec de l’extraction', tone: 'err' },
};

/** Piste d'un statut de CV ; un statut inconnu est traité comme « Importé ». */
export function cvTrack(status: string): CvTrack {
  return CV_TRACK[status] ?? CV_TRACK.uploaded;
}
