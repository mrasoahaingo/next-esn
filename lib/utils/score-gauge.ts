/**
 * Jauge de score en demi-anneau (panneau Score du positionnement) : géométrie SVG et
 * couleurs, sans React. La progression suit les seuils de `scoreTone` ; un arc fin
 * extérieur dit la fiabilité par sa longueur (1/3, 2/3, plein). Testé dans
 * `score-gauge.test.ts`.
 */

import { scoreTone, type ScoreTone } from './score-tone';

export const SCORE_GAUGE = {
  viewBox: '0 0 120 64',
  cx: 60,
  cy: 60,
  radius: 48,
  strokeWidth: 10,
  confidenceRadius: 58,
  confidenceStrokeWidth: 3,
} as const;

/** Deux extrémités exactement opposées rendraient l'arc SVG ambigu. */
const MAX_SWEEP_DEGREES = 179.999;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Demi-anneau de la gauche (`cx - r`, `cy`) vers la droite en passant par le haut, balayant
 * `percent` % de 180°. Chaîne vide à 0 % ou moins ; plafonné à 100 %. À 100 %, le même
 * chemin sert de piste.
 */
export function gaugeArcPath(percent: number, radius: number, cx: number, cy: number): string {
  const clamped = Math.min(100, Math.max(0, percent));
  if (clamped <= 0) return '';
  const sweep = Math.min(MAX_SWEEP_DEGREES, (clamped / 100) * 180);
  const theta = ((180 - sweep) * Math.PI) / 180;
  const x0 = round2(cx - radius);
  const y0 = round2(cy);
  const x1 = round2(cx + radius * Math.cos(theta));
  const y1 = round2(cy - radius * Math.sin(theta));
  return `M ${x0} ${y0} A ${radius} ${radius} 0 0 1 ${x1} ${y1}`;
}

/** Fiabilité du score → longueur de l'arc extérieur ; `null` quand elle n'est pas évaluée. */
export function confidenceToPercent(
  confidence: 'low' | 'medium' | 'high' | null | undefined,
): number | null {
  switch (confidence) {
    case 'low':
      return 33;
    case 'medium':
      return 67;
    case 'high':
      return 100;
    default:
      return null;
  }
}

const SCORE_GAUGE_FILL: Record<ScoreTone, string> = {
  strong: 'var(--success-vivid)',
  partial: 'var(--warning-vivid)',
  weak: 'var(--destructive-vivid)',
};

/** Couleur de la progression (jeton CSS), mêmes seuils que `scoreTone`. */
export function scoreGaugeFill(score: number): string {
  return SCORE_GAUGE_FILL[scoreTone(score)];
}
