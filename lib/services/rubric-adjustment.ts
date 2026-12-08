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
 * bloquant n'a pas de poids. Un critère pondéré sans poids saisi reçoit la moyenne des
 * autres. Les points clés sans niveau d'exigence ni poids (contexte) ne sont pas touchés.
 */
export function applyRubricAdjustment(
  keyPoints: ReadonlyArray<KeyPoint>,
  adjustments: ReadonlyArray<RubricAdjustment>,
): KeyPoint[] {
  const byId = new Map(adjustments.map((adjustment) => [adjustment.id, adjustment]));
  const adjusted = keyPoints.map((kp): KeyPoint => {
    const adjustment = byId.get(kp.id);
    if (!adjustment) return kp;
    if (adjustment.requirementTier === 'hard_constraint') {
      return { ...kp, requirementTier: 'hard_constraint', importanceWeight: undefined };
    }
    const points = adjustment.weightPoints;
    return {
      ...kp,
      requirementTier: adjustment.requirementTier,
      importanceWeight:
        typeof points === 'number' && Number.isFinite(points) && points > 0
          ? points / 100
          : isGate(kp)
            ? undefined
            : kp.importanceWeight,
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
