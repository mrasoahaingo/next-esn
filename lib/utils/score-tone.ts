/**
 * Ton d'un score de matching (0–100), partagé par toute l'UI produit.
 *
 * Les seuils étaient recopiés dans le tableau de bord, la barre latérale et
 * l'analyse de positionnement ; ils vivent désormais ici, avec les classes
 * Tailwind correspondantes (jetons `success`, `warning`, `destructive` de
 * `app/globals.css`). Même score, même couleur, partout.
 */
export type ScoreTone = 'strong' | 'partial' | 'weak';

export const SCORE_THRESHOLDS = {
  /** À partir de ce score, le matching est jugé solide. */
  strong: 70,
  /** À partir de ce score (et sous `strong`), le matching est partiel. */
  partial: 40,
} as const;

export function scoreTone(score: number): ScoreTone {
  if (score >= SCORE_THRESHOLDS.strong) return 'strong';
  if (score >= SCORE_THRESHOLDS.partial) return 'partial';
  return 'weak';
}

/** Couleur du texte (chiffre du score, libellé). */
export const SCORE_TONE_TEXT: Record<ScoreTone, string> = {
  strong: 'text-success',
  partial: 'text-warning',
  weak: 'text-destructive',
};

/** Fond doux derrière un score (pastille, tuile), à combiner avec `SCORE_TONE_TEXT`. */
export const SCORE_TONE_SOFT_BG: Record<ScoreTone, string> = {
  strong: 'bg-success-soft',
  partial: 'bg-warning-soft',
  weak: 'bg-destructive-soft',
};

/** Couleur pleine (barre de progression, segment de graphique). */
export const SCORE_TONE_FILL: Record<ScoreTone, string> = {
  strong: 'bg-success-vivid',
  partial: 'bg-warning-vivid',
  weak: 'bg-destructive-vivid',
};

/** Libellé court, en français, pour une légende ou un titre accessible. */
export const SCORE_TONE_LABEL: Record<ScoreTone, string> = {
  strong: 'Solide',
  partial: 'Partiel',
  weak: 'Faible',
};

export function scoreToneText(score: number): string {
  return SCORE_TONE_TEXT[scoreTone(score)];
}

export function scoreToneSoftBg(score: number): string {
  return SCORE_TONE_SOFT_BG[scoreTone(score)];
}

// ─── Fiabilité du score (r33) ─────────────────────────────────────────────────
export type ScoreConfidence = 'low' | 'medium' | 'high';

/** Mot court sous un score (« fiabilité élevée »), même vocabulaire que l'analyse. */
export const SCORE_CONFIDENCE_LABEL: Record<ScoreConfidence, string> = {
  high: 'fiabilité élevée',
  medium: 'fiabilité moyenne',
  low: 'fiabilité faible',
};

/** Le libellé d'une fiabilité connue, `null` sinon (analyses anciennes sans ce champ). */
export function scoreConfidenceLabel(confidence: string | null | undefined): string | null {
  if (confidence === 'high' || confidence === 'medium' || confidence === 'low') return SCORE_CONFIDENCE_LABEL[confidence];
  return null;
}
