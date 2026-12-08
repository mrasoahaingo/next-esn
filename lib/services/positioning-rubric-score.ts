import type {
  JobPostingAnalysis,
  JobPostingKeyPointAspect,
  JobPostingRequirementTier,
  PositioningRubric,
  PositioningRubricCriterion,
  PositioningRubricVerdict,
  PositioningSkillMatch,
} from '@/lib/schema';
import { tokenizeEvidenceText } from '@/lib/services/positioning-evidence';

// ─── Score sur le barème de la mission (phase 15) ────────────────────────────
// Le modèle juge chaque point clé (branche « compétences ») ; le code vérifie la
// preuve puis additionne. Les critères éliminatoires ne donnent pas de points :
// ils décident si le profil est présentable. Fonctions pures.

type KeyPoint = JobPostingAnalysis['keyPoints'][number];
type Confidence = 'low' | 'medium' | 'high';

/** Part des points selon le jugement du modèle (D-07). */
export const RELEVANCE_FACTOR = { strong: 1, partial: 0.5 } as const;
/** Une preuve qui n'est qu'une mention (liste, résumé, formation) vaut moitié moins (D-07). */
export const MENTION_FACTOR = 0.5;
/** Poids par niveau d'exigence quand le barème n'a pas tous ses `importanceWeight` (D-08). */
export const TIER_DEFAULT_WEIGHT: Record<Exclude<JobPostingRequirementTier, 'hard_constraint'>, number> = {
  must_have: 3,
  should_have: 2,
  nice_to_have: 1,
};
const UNTIERED_DEFAULT_WEIGHT = 2;
/** Sous cette part du poids évaluée par le modèle, le score du modèle est gardé (D-10). */
export const RUBRIC_MIN_COVERAGE = 0.6;
/** Sous cette part, la fiabilité est plafonnée à « faible » (D-12). */
export const RUBRIC_FULL_CONFIDENCE_COVERAGE = 0.8;

/** Écart, en points, à partir duquel le score du modèle et le score calculé se contredisent (D-19). */
export const RUBRIC_MODEL_DIVERGENCE = 20;

/** Aspects qui ne se prouvent pas par une expérience (localisation, langue, disponibilité). */
const DECLARATIVE_ASPECTS: ReadonlySet<JobPostingKeyPointAspect> = new Set(['constraints', 'other']);

const round1 = (n: number): number => Math.round(n * 10) / 10;
const sameLabel = (a: string, b: string): boolean =>
  tokenizeEvidenceText(a).join(' ') === tokenizeEvidenceText(b).join(' ');

function hasProof(match: PositioningSkillMatch): boolean {
  return match.evidenceStatus === 'verified' || match.evidenceStatus === 'repaired';
}

/** Le verdict d'une entrée du modèle pour un point clé, et la part des points qu'elle rapporte. */
export function judgeCriterion(
  keyPoint: Pick<KeyPoint, 'aspect'>,
  match: PositioningSkillMatch,
): { verdict: PositioningRubricVerdict; factor: number } {
  if (match.relevance === 'missing') return { verdict: 'absent', factor: 0 };
  if (!hasProof(match)) return { verdict: 'unproven', factor: 0 };

  const base = RELEVANCE_FACTOR[match.relevance];
  const onlyMentioned =
    (match.evidenceKind === 'mentioned' || match.evidenceKind === 'training') &&
    !DECLARATIVE_ASPECTS.has(keyPoint.aspect);
  if (onlyMentioned) return { verdict: 'mentioned', factor: base * MENTION_FACTOR };
  return { verdict: match.relevance === 'strong' ? 'proven' : 'partial', factor: base };
}

function bestJudgement(
  keyPoint: KeyPoint,
  skillMatches: ReadonlyArray<PositioningSkillMatch>,
): { verdict: PositioningRubricVerdict; factor: number } {
  const id = keyPoint.id.trim().toLowerCase();
  let candidates = skillMatches.filter((match) => match.keyPointId?.trim().toLowerCase() === id);
  if (candidates.length === 0) {
    // Le modèle a pu oublier `keyPointId` : on rattache par libellé identique, rien de plus large.
    candidates = skillMatches.filter((match) => !match.keyPointId?.trim() && sameLabel(match.skill, keyPoint.label));
  }
  if (candidates.length === 0) return { verdict: 'unassessed', factor: 0 };
  return candidates
    .map((match) => judgeCriterion(keyPoint, match))
    .reduce((best, current) => (current.factor > best.factor ? current : best));
}

function weightsFor(weighted: ReadonlyArray<KeyPoint>): number[] {
  const declared = weighted.map((kp) => kp.importanceWeight);
  const raw = declared.every((w): w is number => typeof w === 'number' && w > 0)
    ? declared
    : weighted.map((kp) =>
        kp.requirementTier && kp.requirementTier !== 'hard_constraint'
          ? TIER_DEFAULT_WEIGHT[kp.requirementTier]
          : UNTIERED_DEFAULT_WEIGHT,
      );
  const total = raw.reduce((sum, w) => sum + w, 0);
  return raw.map((w) => w / total);
}

/**
 * Calcule le score d'un positionnement sur le barème de la mission. Sans critère
 * pondérable, ou si le modèle a évalué moins de 60 % du poids, la méthode reste
 * `model` : le score du modèle est gardé et la raison est donnée (D-10).
 */
export function computeRubricScore(input: {
  keyPoints: ReadonlyArray<KeyPoint> | null | undefined;
  skillMatches: ReadonlyArray<PositioningSkillMatch> | null | undefined;
}): PositioningRubric {
  const keyPoints = input.keyPoints ?? [];
  const skillMatches = input.skillMatches ?? [];
  const gates = keyPoints.filter((kp) => kp.requirementTier === 'hard_constraint');
  // Un point clé sans niveau d'exigence ni poids n'est pas un critère : c'est du contexte
  // (rémunération, culture d'entreprise) que les anciens barèmes listaient à plat (D-18).
  const weighted = keyPoints.filter(
    (kp) =>
      kp.requirementTier !== 'hard_constraint' &&
      (kp.requirementTier !== undefined || (typeof kp.importanceWeight === 'number' && kp.importanceWeight > 0)),
  );

  if (weighted.length === 0) return { method: 'model', reason: 'no_rubric', criteria: [] };

  const weights = weightsFor(weighted);
  const weightedCriteria: PositioningRubricCriterion[] = weighted.map((kp, index) => {
    const { verdict, factor } = bestJudgement(kp, skillMatches);
    const weight = weights[index];
    return {
      keyPointId: kp.id,
      label: kp.label,
      ...(kp.requirementTier ? { tier: kp.requirementTier } : {}),
      weight,
      verdict,
      factor,
      points: round1(100 * weight * factor),
      maxPoints: round1(100 * weight),
    };
  });
  const gateCriteria: PositioningRubricCriterion[] = gates.map((kp) => {
    const { verdict, factor } = bestJudgement(kp, skillMatches);
    return { keyPointId: kp.id, label: kp.label, tier: 'hard_constraint', weight: 0, verdict, factor, points: 0, maxPoints: 0 };
  });

  const criteria = [...gateCriteria, ...weightedCriteria];
  const coverage = weightedCriteria
    .filter((criterion) => criterion.verdict !== 'unassessed')
    .reduce((sum, criterion) => sum + criterion.weight, 0);
  const decision = gateCriteria.every((criterion) => criterion.verdict === 'proven') ? 'presentable' : 'to_check';

  if (coverage < RUBRIC_MIN_COVERAGE) {
    return { method: 'model', reason: 'low_coverage', coverage: Math.round(coverage * 100) / 100, decision, criteria };
  }

  const score = Math.round(100 * weightedCriteria.reduce((sum, criterion) => sum + criterion.weight * criterion.factor, 0));
  return { method: 'rubric', score, decision, coverage: Math.min(1, Math.round(coverage * 100) / 100), criteria };
}

const CONFIDENCE_ORDER: Confidence[] = ['low', 'medium', 'high'];

/** Fiabilité la plus haute que le calcul autorise (D-12) ; `null` quand le barème n'a pas servi. */
export function rubricConfidenceCap(rubric: PositioningRubric | null | undefined): Confidence | null {
  if (!rubric || rubric.method !== 'rubric') return null;
  if ((rubric.coverage ?? 1) < RUBRIC_FULL_CONFIDENCE_COVERAGE) return 'low';
  const shaky = rubric.criteria.some((c) => c.verdict === 'unproven' || c.verdict === 'unassessed');
  if (shaky || rubric.decision === 'to_check') return 'medium';
  return 'high';
}

/**
 * Écart entre le score que le modèle proposait et le score calculé, quand il est assez grand
 * pour compter (D-19). Le barème ne voit pas tout (le niveau attendu, par exemple) : un grand
 * écart ne change pas le score, il demande une relecture.
 */
export function scoreDivergence(
  rubric: PositioningRubric | null | undefined,
  modelScore: number | null | undefined,
): number | null {
  if (!rubric || rubric.method !== 'rubric' || typeof rubric.score !== 'number' || typeof modelScore !== 'number') {
    return null;
  }
  const gap = Math.abs(Math.round(modelScore) - rubric.score);
  return gap >= RUBRIC_MODEL_DIVERGENCE ? gap : null;
}

/** La fiabilité du modèle, ramenée sous le plafond du calcul. */
export function capConfidence(
  model: Confidence | undefined,
  rubric: PositioningRubric | null | undefined,
  modelScore?: number | null,
): Confidence | undefined {
  let cap = rubricConfidenceCap(rubric);
  if (cap === 'high' && scoreDivergence(rubric, modelScore) !== null) cap = 'medium';
  if (!cap) return model;
  if (!model) return cap;
  return CONFIDENCE_ORDER.indexOf(model) <= CONFIDENCE_ORDER.indexOf(cap) ? model : cap;
}

const plural = (n: number, one: string, many: string): string => `${n} ${n > 1 ? many : one}`;

/** Ce que le calcul a relevé, en une phrase : s'ajoute à la note de fiabilité du modèle. */
export function rubricConfidenceNote(
  rubric: PositioningRubric | null | undefined,
  modelScore?: number | null,
): string | null {
  if (!rubric || rubric.method !== 'rubric') return null;
  const count = (verdict: PositioningRubricVerdict, gate: boolean): number =>
    rubric.criteria.filter((c) => c.verdict === verdict && (c.tier === 'hard_constraint') === gate).length;
  const parts: string[] = [];
  const unproven = count('unproven', false);
  const unassessed = count('unassessed', false);
  const gatesToCheck = rubric.criteria.filter((c) => c.tier === 'hard_constraint' && c.verdict !== 'proven').length;
  if (unproven > 0) parts.push(`${plural(unproven, 'critère', 'critères')} sans citation retrouvée dans le CV`);
  if (unassessed > 0) parts.push(`${plural(unassessed, 'critère non évalué', 'critères non évalués')}`);
  if (gatesToCheck > 0) parts.push(`${plural(gatesToCheck, 'critère éliminatoire', 'critères éliminatoires')} à vérifier`);
  const gap = scoreDivergence(rubric, modelScore);
  if (gap !== null) {
    parts.push(`le modèle proposait ${Math.round(modelScore as number)}, soit ${gap} points d’écart avec le calcul, à relire`);
  }
  if (parts.length === 0) return null;
  return `Calcul sur le barème : ${parts.join(' ; ')}.`;
}
