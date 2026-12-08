import type { JobPostingAnalysis, JobPostingRequirementTier } from '@/lib/schema';
import { rubricWeights } from '@/lib/services/positioning-rubric-score';

// ─── Barème ajusté par le recruteur (phase 18) ───────────────────────────────
// Le recruteur change le niveau d'exigence et le poids des critères, pas leur libellé ni
// leur liste : les jugements déjà posés restent valables. Fonctions pures.

type KeyPoint = JobPostingAnalysis['keyPoints'][number];

export type RubricAdjustment = {
  /** Identifiant du point clé. */
  id: string;
  requirementTier: JobPostingRequirementTier;
  /** Points sur 100 saisis par le recruteur ; ignoré pour un critère bloquant. */
  weightPoints?: number;
};

const isGate = (kp: Pick<KeyPoint, 'requirementTier'>): boolean => kp.requirementTier === 'hard_constraint';
const hasWeight = (kp: KeyPoint): kp is KeyPoint & { importanceWeight: number } =>
  typeof kp.importanceWeight === 'number' && kp.importanceWeight > 0;

/**
 * Applique les ajustements aux points clés : niveau d'exigence, puis poids ramenés à une
 * somme de 1 entre critères pondérés (règle de trois sur les points saisis). Un critère
 * non touché garde la part du score qu'il avait vraiment (celle du calcul, y compris quand
 * elle venait des poids par défaut de son niveau). Un critère bloquant n'a pas de poids.
 * Un critère qui entre dans le score sans points saisis reçoit la moyenne des autres. Les
 * points clés sans niveau d'exigence ni poids (contexte) ne sont pas touchés.
 */
export function applyRubricAdjustment(
  keyPoints: ReadonlyArray<KeyPoint>,
  adjustments: ReadonlyArray<RubricAdjustment>,
): KeyPoint[] {
  const byId = new Map(adjustments.map((adjustment) => [adjustment.id, adjustment]));
  const shares = new Map(rubricWeights(keyPoints).map(({ keyPoint, weight }) => [keyPoint.id, weight]));
  const adjusted = keyPoints.map((kp): KeyPoint => {
    const adjustment = byId.get(kp.id);
    const share = shares.get(kp.id);
    if (!adjustment) return share === undefined ? kp : { ...kp, importanceWeight: share };
    if (adjustment.requirementTier === 'hard_constraint') {
      return { ...kp, requirementTier: 'hard_constraint', importanceWeight: undefined };
    }
    const points = adjustment.weightPoints;
    return {
      ...kp,
      requirementTier: adjustment.requirementTier,
      importanceWeight: typeof points === 'number' && Number.isFinite(points) && points > 0 ? points / 100 : share,
    };
  });

  const inRubric = (kp: KeyPoint): boolean => !isGate(kp) && (kp.requirementTier !== undefined || hasWeight(kp));
  const known = adjusted.filter((kp) => inRubric(kp) && hasWeight(kp)).map((kp) => kp.importanceWeight as number);
  if (known.length === 0) return adjusted;
  const fallback = known.reduce((sum, w) => sum + w, 0) / known.length;
  const raw = (kp: KeyPoint): number => (hasWeight(kp) ? kp.importanceWeight : fallback);
  const total = adjusted.filter(inRubric).reduce((sum, kp) => sum + raw(kp), 0);
  return adjusted.map((kp) =>
    inRubric(kp) ? { ...kp, importanceWeight: Math.round((raw(kp) / total) * 1000) / 1000 } : kp,
  );
}

/** Vrai quand les ajustements changent quelque chose au barème (niveau d'exigence ou part du score). */
export function rubricAdjustmentChanges(
  before: ReadonlyArray<KeyPoint>,
  after: ReadonlyArray<KeyPoint>,
): boolean {
  const shares = (keyPoints: ReadonlyArray<KeyPoint>): Map<string, number> =>
    new Map(rubricWeights(keyPoints).map(({ keyPoint, weight }) => [keyPoint.id, weight]));
  const sharesBefore = shares(before);
  const sharesAfter = shares(after);
  const tierAfter = new Map(after.map((kp) => [kp.id, kp.requirementTier]));
  return before.some(
    (kp) =>
      tierAfter.get(kp.id) !== kp.requirementTier ||
      Math.abs((sharesAfter.get(kp.id) ?? 0) - (sharesBefore.get(kp.id) ?? 0)) >= 0.002,
  );
}

// ─── Saisie du barème à l'écran ──────────────────────────────────────────────

/** Une ligne du barème en cours de saisie : `none` = point de contexte, hors barème. */
export type RubricDraftRow = {
  tier: JobPostingRequirementTier | 'none';
  /** Points sur 100, tels que saisis ; vide pour un critère bloquant ou hors barème. */
  points: string;
};

export type RubricDraft = Record<string, RubricDraftRow>;

const isWeightedTier = (tier: RubricDraftRow['tier']): boolean => tier !== 'none' && tier !== 'hard_constraint';

/** Le barème tel qu'il est, prêt à être saisi : la part de chaque critère en points entiers. */
export function initialRubricDraft(keyPoints: ReadonlyArray<KeyPoint>): RubricDraft {
  const shares = new Map(rubricWeights(keyPoints).map(({ keyPoint, weight }) => [keyPoint.id, weight]));
  return Object.fromEntries(
    keyPoints.map((kp): [string, RubricDraftRow] => {
      const share = shares.get(kp.id);
      return [
        kp.id,
        {
          tier: kp.requirementTier ?? 'none',
          points: kp.requirementTier && share !== undefined ? String(Math.max(1, Math.round(share * 100))) : '',
        },
      ];
    }),
  );
}

/** Points proposés à un critère qui entre dans le score : la moyenne des autres, 10 à défaut. */
export function defaultDraftPoints(draft: RubricDraft): string {
  const points = Object.values(draft)
    .filter((row) => isWeightedTier(row.tier))
    .map((row) => Number(row.points))
    .filter((n) => Number.isFinite(n) && n > 0);
  if (points.length === 0) return '10';
  return String(Math.max(1, Math.round(points.reduce((sum, n) => sum + n, 0) / points.length)));
}

/** Total des points saisis sur les critères pondérés. */
export function rubricDraftTotal(draft: RubricDraft): number {
  return Object.values(draft)
    .filter((row) => isWeightedTier(row.tier))
    .reduce((sum, row) => sum + (Number.isFinite(Number(row.points)) ? Number(row.points) : 0), 0);
}

/** Ce qui empêche d'enregistrer la saisie, en une phrase ; `null` quand elle est valable. */
export function rubricDraftError(draft: RubricDraft): string | null {
  const weighted = Object.values(draft).filter((row) => isWeightedTier(row.tier));
  if (weighted.length === 0) return 'Gardez au moins un critère pondéré : sans lui, aucun score ne se calcule.';
  const valid = weighted.every((row) => {
    const n = Number(row.points);
    return row.points.trim() !== '' && Number.isFinite(n) && n >= 1 && n <= 100;
  });
  return valid ? null : 'Donnez à chaque critère pondéré entre 1 et 100 points.';
}

/** Les ajustements à envoyer : seulement les lignes que le recruteur a changées. */
export function rubricDraftAdjustments(keyPoints: ReadonlyArray<KeyPoint>, draft: RubricDraft): RubricAdjustment[] {
  const initial = initialRubricDraft(keyPoints);
  return keyPoints.flatMap((kp): RubricAdjustment[] => {
    const row = draft[kp.id];
    const before = initial[kp.id];
    if (!row || !before || row.tier === 'none') return [];
    const weighted = isWeightedTier(row.tier);
    const changed = row.tier !== before.tier || (weighted && Number(row.points) !== Number(before.points));
    if (!changed) return [];
    return [{ id: kp.id, requirementTier: row.tier, ...(weighted ? { weightPoints: Number(row.points) } : {}) }];
  });
}
