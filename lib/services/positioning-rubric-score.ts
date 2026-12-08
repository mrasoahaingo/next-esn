import type {
  JobPostingAnalysis,
  JobPostingKeyPointAspect,
  JobPostingRequirementTier,
  PositioningAnalysis,
  PositioningRubric,
  PositioningRubricCriterion,
  PositioningRubricVerdict,
  PositioningSkillMatch,
} from '@/lib/schema';
import { tokenizeEvidenceText } from '@/lib/services/positioning-evidence';
import { SCORE_THRESHOLDS } from '@/lib/utils/score-tone';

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

/**
 * Nombre de jugements de la branche « compétences » par analyse. Sur les critères limites,
 * le modèle hésite entre deux niveaux d'un passage à l'autre : un critère lourd qui bascule
 * déplace le score de dix points. Chaque critère reçoit donc la moyenne des points de trois
 * jugements : deux analyses du même dossier s'écartent alors en moyenne de 3,6 points au
 * lieu de 5,6, et de moins de 7,3 points neuf fois sur dix au lieu de 13 (mesuré le
 * 2026-12-08 sur 110 jugements de quatre dossiers). La médiane (3,9 et 8,3) laisse des
 * marches : deux « partiel » sur trois coûtent d'un coup la moitié du critère.
 */
export const SKILL_JUDGEMENTS = 3;
/** Part du poids jugée différemment d'un jugement à l'autre à partir de laquelle la fiabilité est plafonnée. */
export const SPLIT_WEIGHT_CONFIDENCE_CAP = 0.3;

/** Identifiant réservé du critère « niveau d'expertise attendu » dans `skillMatches` et dans le barème calculé. */
export const EXPERTISE_LEVEL_KEY_POINT_ID = 'expertise-level';
/**
 * Plafond du score quand le niveau attendu n'est pas atteint (D-24). Les prompts donnent au
 * niveau la priorité sur les technologies : un profil nettement sous le niveau reste dans la
 * zone « faible » des couleurs de score, quelles que soient ses technologies.
 *
 * Seul « non atteint » plafonne. Le modèle est sévère et instable entre « atteint » et « à
 * confirmer » (un senior de 19 ans d'expérience jugé l'un puis l'autre, mesuré le 2026-12-08) :
 * un plafond à ce niveau ferait sauter le score de 14 points d'une analyse à l'autre. « À
 * confirmer » ne touche donc pas au score : il passe la décision à « sous réserve ».
 */
export const LEVEL_NOT_MET_SCORE_CAP = SCORE_THRESHOLDS.partial - 1;

const BAND_LABEL: Record<string, string> = {
  junior: 'junior',
  confirmed: 'confirmé',
  senior: 'senior',
  expert_lead: 'expert ou lead',
};

/**
 * Le niveau d'expertise attendu, sous la forme d'un point clé que la branche « compétences »
 * juge comme les autres. `null` quand la mission n'en dit rien d'exploitable.
 */
export function expertiseLevelKeyPoint(jobAnalysis: Partial<JobPostingAnalysis> | null | undefined): KeyPoint | null {
  const level = jobAnalysis?.expectedExpertiseLevel;
  const band = level?.interpretedBand;
  if (!level || !band || band === 'unclear' || !BAND_LABEL[band]) return null;
  const stated = level.statedLevel?.trim();
  const sought = [
    stated && !/^non précisé/i.test(stated) ? stated : null,
    typeof level.minYearsHint === 'number' && level.minYearsHint > 0
      ? `${level.minYearsHint} ans d’expérience au minimum`
      : null,
  ].filter(Boolean);
  return {
    id: EXPERTISE_LEVEL_KEY_POINT_ID,
    label: `Niveau attendu : ${BAND_LABEL[band]}`,
    aspect: 'other',
    canonicalSkillKey: undefined,
    category: 'Niveau',
    importanceRank: 0,
    roleInMission: level.summary ?? '',
    requirementTier: 'hard_constraint',
    importanceWeight: undefined,
    evidenceTypeExpected: undefined,
    valueSought: sought.length > 0 ? sought.join(' · ') : undefined,
    scoringRubricHint: undefined,
  };
}

/** Les points clés sur lesquels l'analyse est jugée : le niveau attendu d'abord, puis ceux du barème. */
export function scoringKeyPoints(jobAnalysis: Partial<JobPostingAnalysis> | null | undefined): KeyPoint[] {
  const level = expertiseLevelKeyPoint(jobAnalysis);
  const keyPoints = jobAnalysis?.keyPoints ?? [];
  return level ? [level, ...keyPoints.filter((kp) => kp.id !== EXPERTISE_LEVEL_KEY_POINT_ID)] : [...keyPoints];
}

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
  // Le modèle a pu oublier `keyPointId` : on rattache par libellé identique, rien de plus large.
  const candidates = skillMatchesForKeyPoint(keyPoint, skillMatches);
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

const VERDICT_RANK: Record<PositioningRubricVerdict, number> = {
  unassessed: 0,
  absent: 1,
  unproven: 2,
  mentioned: 3,
  partial: 4,
  proven: 5,
};

/** Les points clés qui comptent dans le score : un niveau d'exigence ou un poids (D-18). */
function weightedKeyPoints(keyPoints: ReadonlyArray<KeyPoint>): KeyPoint[] {
  return keyPoints.filter(
    (kp) =>
      kp.requirementTier !== 'hard_constraint' &&
      (kp.requirementTier !== undefined || (typeof kp.importanceWeight === 'number' && kp.importanceWeight > 0)),
  );
}

/** Les critères pondérés d'un barème et la part du score de chacun (somme 1). */
export function rubricWeights(
  keyPoints: ReadonlyArray<KeyPoint> | null | undefined,
): Array<{ keyPoint: KeyPoint; weight: number }> {
  const weighted = weightedKeyPoints(keyPoints ?? []);
  const weights = weightsFor(weighted);
  return weighted.map((keyPoint, index) => ({ keyPoint, weight: weights[index] }));
}

/** Vrai quand la mission a un barème sur lequel calculer un score. */
export function hasScoringRubric(keyPoints: ReadonlyArray<KeyPoint> | null | undefined): boolean {
  return weightedKeyPoints(keyPoints ?? []).length > 0;
}

/** Ce que donnent plusieurs jugements d'un même point clé quand ils diffèrent. */
export type JudgementSplit = {
  /** Le verdict de chaque jugement, dans l'ordre. */
  verdicts: PositioningRubricVerdict[];
  /** La moyenne de leurs parts de points : c'est elle qui compte dans le score. */
  factor: number;
};

/**
 * Réunit plusieurs jugements de la branche « compétences » en un seul. Pour chaque point
 * clé, les entrées affichées (commentaire, citation, verdict) sont celles du jugement médian
 * (avec deux jugements, le plus bas) ; quand les jugements diffèrent, `splits` garde le
 * verdict de chacun et la moyenne de leurs parts de points, qui remplace celle du médian
 * dans le score. Les compétences hors barème viennent du premier jugement.
 */
export function mergeSkillJudgements(input: {
  keyPoints: ReadonlyArray<KeyPoint> | null | undefined;
  judgements: ReadonlyArray<ReadonlyArray<PositioningSkillMatch>>;
}): { skillMatches: PositioningSkillMatch[]; splits: Record<string, JudgementSplit> } {
  const { judgements } = input;
  const keyPoints = input.keyPoints ?? [];
  if (judgements.length === 0) return { skillMatches: [], splits: {} };
  if (judgements.length === 1 || keyPoints.length === 0) return { skillMatches: [...judgements[0]], splits: {} };

  const attached = new Set<PositioningSkillMatch>();
  const skillMatches: PositioningSkillMatch[] = [];
  const splits: Record<string, JudgementSplit> = {};
  for (const keyPoint of keyPoints) {
    const views = judgements.map((list, index) => {
      const entries = skillMatchesForKeyPoint(keyPoint, list);
      if (index === 0) entries.forEach((entry) => attached.add(entry));
      return { index, entries, ...bestJudgement(keyPoint, list) };
    });
    const sorted = [...views].sort(
      (a, b) => a.factor - b.factor || VERDICT_RANK[a.verdict] - VERDICT_RANK[b.verdict] || a.index - b.index,
    );
    skillMatches.push(...sorted[Math.floor((sorted.length - 1) / 2)].entries);
    if (new Set(views.map((view) => view.verdict)).size > 1) {
      splits[keyPoint.id] = {
        verdicts: views.map((view) => view.verdict),
        factor: views.reduce((sum, view) => sum + view.factor, 0) / views.length,
      };
    }
  }
  skillMatches.push(...judgements[0].filter((entry) => !attached.has(entry)));
  return { skillMatches, splits };
}

/**
 * Calcule le score d'un positionnement sur le barème de la mission. Sans critère
 * pondérable, ou si le modèle a évalué moins de 60 % du poids, la méthode reste
 * `model` : le score du modèle est gardé et la raison est donnée (D-10).
 */
export function computeRubricScore(input: {
  keyPoints: ReadonlyArray<KeyPoint> | null | undefined;
  skillMatches: ReadonlyArray<PositioningSkillMatch> | null | undefined;
  /** Points clés où les jugements diffèrent : leurs verdicts et la part de points moyenne (`mergeSkillJudgements`). */
  judgementSplits?: Record<string, JudgementSplit>;
  /** Années d'expérience du candidat et minimum demandé par la fiche, pour le critère de niveau. */
  level?: { candidateYears?: number; requiredYears?: number };
}): PositioningRubric {
  const keyPoints = input.keyPoints ?? [];
  const skillMatches = input.skillMatches ?? [];
  const gates = keyPoints.filter((kp) => kp.requirementTier === 'hard_constraint');
  // Un point clé sans niveau d'exigence ni poids n'est pas un critère : c'est du contexte
  // (rémunération, culture d'entreprise) que les anciens barèmes listaient à plat (D-18).
  const weighted = weightedKeyPoints(keyPoints);
  const splitOf = (kp: KeyPoint): JudgementSplit | undefined => {
    const found = input.judgementSplits?.[kp.id];
    return found && found.verdicts.length > 1 ? found : undefined;
  };

  if (weighted.length === 0) return { method: 'model', reason: 'no_rubric', criteria: [] };

  const weights = weightsFor(weighted);
  const weightedCriteria: PositioningRubricCriterion[] = weighted.map((kp, index) => {
    const judged = bestJudgement(kp, skillMatches);
    const split = splitOf(kp);
    // Jugements partagés : le verdict affiché reste celui du jugement médian, les points sont la moyenne.
    const verdict = judged.verdict;
    const factor = split ? split.factor : judged.factor;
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
      ...(split ? { judgements: split.verdicts } : {}),
    };
  });
  let levelYears: PositioningRubric['levelYears'];
  const gateCriteria: PositioningRubricCriterion[] = gates.flatMap((kp): PositioningRubricCriterion[] => {
    const judged = bestJudgement(kp, skillMatches);
    const split = splitOf(kp);
    if (kp.id === EXPERTISE_LEVEL_KEY_POINT_ID) {
      // Le modèle n'a pas jugé le niveau : pas de critère, donc pas de plafond.
      if (judged.verdict === 'unassessed') return [];
      // Garde-fou calculé : sous le minimum d'années que la fiche demande, le niveau reste à confirmer.
      const { candidateYears, requiredYears } = input.level ?? {};
      const short =
        typeof candidateYears === 'number' && typeof requiredYears === 'number' && requiredYears > 0 && candidateYears < requiredYears;
      if (short) levelYears = { candidate: candidateYears, required: requiredYears };
      // « Non atteint » plafonne le score : il faut que tous les jugements le disent.
      const unanimous = !split || split.verdicts.every((v) => v === 'absent');
      const verdict =
        judged.verdict === 'absent' && !unanimous
          ? 'partial'
          : short && judged.verdict === 'proven'
            ? 'partial'
            : judged.verdict;
      return [
        {
          keyPointId: kp.id,
          label: kp.label,
          tier: 'hard_constraint',
          weight: 0,
          verdict,
          factor: verdict === 'proven' ? 1 : verdict === 'absent' ? 0 : 0.5,
          points: 0,
          maxPoints: 0,
          level: true,
          ...(split ? { judgements: split.verdicts } : {}),
        },
      ];
    }
    const { verdict, factor } = judged;
    return [{
      keyPointId: kp.id,
      label: kp.label,
      tier: 'hard_constraint',
      weight: 0,
      verdict,
      factor,
      points: 0,
      maxPoints: 0,
      ...(split ? { judgements: split.verdicts } : {}),
    }];
  });

  const criteria = [...gateCriteria, ...weightedCriteria];
  const coverage = weightedCriteria
    .filter((criterion) => criterion.verdict !== 'unassessed')
    .reduce((sum, criterion) => sum + criterion.weight, 0);
  const decision = decideFromGates(criteria);

  if (coverage < RUBRIC_MIN_COVERAGE) {
    return { method: 'model', reason: 'low_coverage', coverage: Math.round(coverage * 100) / 100, decision, criteria };
  }

  return {
    method: 'rubric',
    ...scored(criteria),
    decision,
    coverage: Math.min(1, Math.round(coverage * 100) / 100),
    ...(levelYears ? { levelYears } : {}),
    criteria,
  };
}

// ─── Corrections du recruteur (phase 16) ─────────────────────────────────────

/** Les trois positions d'un verdict à l'écran, et ce que le recruteur peut choisir. */
export type CriterionState = 'proven' | 'partial' | 'absent';

/** Part des points d'un verdict posé par le recruteur. */
export const RECRUITER_FACTOR: Record<CriterionState, number> = { proven: 1, partial: 0.5, absent: 0 };

const isGate = (criterion: Pick<PositioningRubricCriterion, 'tier'>): boolean => criterion.tier === 'hard_constraint';

/**
 * Ce que l'analyse seule donne comme position. Un éliminatoire non prouvé est « à vérifier »,
 * jamais « absent » : un CV muet ne prouve pas le contraire. Le niveau, lui, se juge sur ce
 * que le CV montre : le modèle peut le dire non atteint.
 */
function computedState(criterion: PositioningRubricCriterion): CriterionState {
  if (criterion.level) {
    if (criterion.verdict === 'proven') return 'proven';
    return criterion.verdict === 'absent' ? 'absent' : 'partial';
  }
  if (isGate(criterion)) return criterion.verdict === 'proven' ? 'proven' : 'partial';
  const factor = criterion.computedFactor ?? criterion.factor;
  if (factor >= 1) return 'proven';
  return factor > 0 ? 'partial' : 'absent';
}

/** La position d'un critère : la correction du recruteur si elle existe, sinon celle de l'analyse. */
export function criterionState(criterion: PositioningRubricCriterion): CriterionState {
  return criterion.recruiterVerdict ?? computedState(criterion);
}

function decideFromGates(criteria: ReadonlyArray<PositioningRubricCriterion>): NonNullable<PositioningRubric['decision']> {
  const gates = criteria.filter(isGate);
  // Seul le recruteur écarte un profil ; l'analyse, au pire, demande de vérifier.
  if (gates.some((criterion) => criterion.recruiterVerdict === 'absent')) return 'blocked';
  return gates.every((criterion) => criterionState(criterion) === 'proven') ? 'presentable' : 'to_check';
}

function scoreOf(criteria: ReadonlyArray<PositioningRubricCriterion>): number {
  return Math.round(100 * criteria.filter((c) => !isGate(c)).reduce((sum, c) => sum + c.weight * c.factor, 0));
}

/** Le plafond que le niveau attendu impose au score ; `null` tant qu'il n'est pas dit non atteint. */
export function levelScoreCap(criteria: ReadonlyArray<PositioningRubricCriterion>): number | null {
  const level = criteria.find((criterion) => criterion.level);
  return level && criterionState(level) === 'absent' ? LEVEL_NOT_MET_SCORE_CAP : null;
}

/** Le score affiché : le total des points, ramené sous le plafond du niveau quand il le dépasse. */
function scored(criteria: ReadonlyArray<PositioningRubricCriterion>): { score: number; scoreBeforeCap?: number } {
  const total = scoreOf(criteria);
  const cap = levelScoreCap(criteria);
  return cap !== null && total > cap ? { score: cap, scoreBeforeCap: total } : { score: total };
}

function withFactor(criterion: PositioningRubricCriterion, factor: number): PositioningRubricCriterion {
  return { ...criterion, factor, points: isGate(criterion) ? 0 : round1(100 * criterion.weight * factor) };
}

/**
 * Pose (ou retire, avec `null`) la correction du recruteur sur un critère, puis recalcule
 * les points, le score et la décision. Choisir la position que l'analyse donnait déjà
 * revient à retirer la correction. Sans effet quand le barème n'a pas servi.
 */
export function applyRecruiterVerdict(
  rubric: PositioningRubric,
  keyPointId: string,
  verdict: CriterionState | null,
): PositioningRubric {
  if (rubric.method !== 'rubric') return rubric;
  const criteria = rubric.criteria.map((criterion) => {
    if (criterion.keyPointId !== keyPointId) return criterion;
    const computed = criterion.computedFactor ?? criterion.factor;
    const { recruiterVerdict: _previous, computedFactor: _kept, ...base } = criterion;
    void _previous;
    void _kept;
    if (verdict === null || verdict === computedState(criterion)) return withFactor(base, computed);
    return { ...withFactor(base, RECRUITER_FACTOR[verdict]), recruiterVerdict: verdict, computedFactor: computed };
  });
  const { scoreBeforeCap: _uncapped, ...rest } = rubric;
  void _uncapped;
  return { ...rest, criteria, ...scored(criteria), decision: decideFromGates(criteria) };
}

/** Retire toutes les corrections du recruteur. */
export function resetRecruiterVerdicts(rubric: PositioningRubric): PositioningRubric {
  return rubric.criteria
    .filter((criterion) => criterion.recruiterVerdict)
    .reduce((current, criterion) => applyRecruiterVerdict(current, criterion.keyPointId, null), rubric);
}

// ─── Barème ajusté par le recruteur (phase 18) ───────────────────────────────

/**
 * Recalcule un barème déjà jugé sur les points clés de la mission tels qu'ils sont
 * maintenant (niveaux d'exigence et poids ajustés par le recruteur), sans rejuger : les
 * verdicts, les jugements partagés et les corrections du recruteur sont gardés. Un critère
 * qui devient bloquant ne donne plus de points ; un bloquant qui devient pondéré compte
 * avec le verdict déjà posé ; un point clé qui n'avait pas été jugé reste « non évalué ».
 * Sans effet quand l'analyse n'avait jugé aucun critère.
 */
export function reweightRubric(
  rubric: PositioningRubric,
  keyPoints: ReadonlyArray<KeyPoint> | null | undefined,
): PositioningRubric {
  if (rubric.criteria.length === 0) return rubric;
  const previous = new Map(rubric.criteria.map((criterion) => [criterion.keyPointId, criterion]));
  const carried = (kp: KeyPoint): Partial<PositioningRubricCriterion> & Pick<PositioningRubricCriterion, 'verdict' | 'factor'> => {
    const found = previous.get(kp.id);
    if (!found) return { verdict: 'unassessed', factor: 0 };
    return {
      verdict: found.verdict,
      factor: found.factor,
      ...(found.recruiterVerdict ? { recruiterVerdict: found.recruiterVerdict } : {}),
      ...(typeof found.computedFactor === 'number' ? { computedFactor: found.computedFactor } : {}),
      ...(found.judgements ? { judgements: found.judgements } : {}),
    };
  };

  const level = rubric.criteria.filter((criterion) => criterion.level);
  const gateCriteria: PositioningRubricCriterion[] = (keyPoints ?? [])
    .filter((kp) => kp.requirementTier === 'hard_constraint' && kp.id !== EXPERTISE_LEVEL_KEY_POINT_ID)
    .map((kp) => ({
      keyPointId: kp.id,
      label: kp.label,
      tier: 'hard_constraint' as const,
      weight: 0,
      ...carried(kp),
      points: 0,
      maxPoints: 0,
    }));
  const weightedCriteria: PositioningRubricCriterion[] = rubricWeights(keyPoints).map(({ keyPoint: kp, weight }) => {
    const kept = carried(kp);
    return {
      keyPointId: kp.id,
      label: kp.label,
      ...(kp.requirementTier ? { tier: kp.requirementTier } : {}),
      weight,
      ...kept,
      points: round1(100 * weight * kept.factor),
      maxPoints: round1(100 * weight),
    };
  });

  const criteria = [...level, ...gateCriteria, ...weightedCriteria];
  const decision = decideFromGates(criteria);
  const coverage = weightedCriteria
    .filter((criterion) => criterion.verdict !== 'unassessed')
    .reduce((sum, criterion) => sum + criterion.weight, 0);
  if (weightedCriteria.length === 0) return { method: 'model', reason: 'no_rubric', decision, criteria };
  if (coverage < RUBRIC_MIN_COVERAGE) {
    return { method: 'model', reason: 'low_coverage', coverage: Math.round(coverage * 100) / 100, decision, criteria };
  }
  return {
    method: 'rubric',
    ...scored(criteria),
    decision,
    coverage: Math.min(1, Math.round(coverage * 100) / 100),
    ...(rubric.levelYears ? { levelYears: rubric.levelYears } : {}),
    criteria,
  };
}

/**
 * Vrai quand le barème jugé porte sur les mêmes critères que ces points clés (le niveau
 * attendu à part). Faux après une nouvelle analyse de la fiche : les identifiants ont
 * changé, et recalculer laisserait des critères « non évalués » à la place des anciens.
 */
export function rubricMatchesKeyPoints(
  rubric: PositioningRubric,
  keyPoints: ReadonlyArray<KeyPoint> | null | undefined,
): boolean {
  const judged = new Set(rubric.criteria.filter((criterion) => !criterion.level).map((criterion) => criterion.keyPointId));
  const expected = [
    ...(keyPoints ?? []).filter((kp) => kp.requirementTier === 'hard_constraint' && kp.id !== EXPERTISE_LEVEL_KEY_POINT_ID),
    ...weightedKeyPoints(keyPoints ?? []),
  ].map((kp) => kp.id);
  return expected.length === judged.size && expected.every((id) => judged.has(id));
}

/**
 * Pose un barème recalculé dans l'analyse : le score affiché est celui du barème quand il
 * sert, sinon celui que le modèle proposait ; la fiabilité reste sous le plafond du calcul.
 */
export function applyRubricToAnalysis<T extends Partial<PositioningAnalysis>>(analysis: T, rubric: PositioningRubric): T {
  const matchScore =
    rubric.method === 'rubric' && typeof rubric.score === 'number'
      ? rubric.score
      : (analysis.modelMatchScore ?? analysis.matchScore);
  const confidence = capConfidence(analysis.matchScoreConfidence, rubric, analysis.modelMatchScore);
  return {
    ...analysis,
    rubric,
    ...(typeof matchScore === 'number' ? { matchScore } : {}),
    ...(confidence ? { matchScoreConfidence: confidence } : {}),
  };
}

/** Les entrées de l'analyse rattachées à un point clé (par identifiant, à défaut par libellé identique). */
export function skillMatchesForKeyPoint(
  keyPoint: { id: string; label: string },
  skillMatches: ReadonlyArray<PositioningSkillMatch>,
): PositioningSkillMatch[] {
  const id = keyPoint.id.trim().toLowerCase();
  const byId = skillMatches.filter((match) => match.keyPointId?.trim().toLowerCase() === id);
  if (byId.length > 0) return byId;
  return skillMatches.filter((match) => !match.keyPointId?.trim() && sameLabel(match.skill, keyPoint.label));
}

const CONFIDENCE_ORDER: Confidence[] = ['low', 'medium', 'high'];

/** Fiabilité la plus haute que le calcul autorise (D-12) ; `null` quand le barème n'a pas servi. */
export function rubricConfidenceCap(rubric: PositioningRubric | null | undefined): Confidence | null {
  if (!rubric || rubric.method !== 'rubric') return null;
  if ((rubric.coverage ?? 1) < RUBRIC_FULL_CONFIDENCE_COVERAGE) return 'low';
  const shaky = rubric.criteria.some((c) => c.verdict === 'unproven' || c.verdict === 'unassessed');
  // Une bonne part du poids jugée différemment d'un jugement à l'autre : le score est moins sûr.
  const splitWeight = rubric.criteria.filter((c) => c.judgements).reduce((sum, c) => sum + c.weight, 0);
  if (shaky || rubric.decision === 'to_check' || splitWeight >= SPLIT_WEIGHT_CONFIDENCE_CAP) return 'medium';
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
  const gatesToCheck = rubric.criteria.filter((c) => c.tier === 'hard_constraint' && !c.level && c.verdict !== 'proven').length;
  const level = rubric.criteria.find((c) => c.level);
  if (level && criterionState(level) !== 'proven') {
    const capped = typeof rubric.scoreBeforeCap === 'number' ? `, score plafonné à ${rubric.score}` : '';
    parts.push(`niveau attendu ${criterionState(level) === 'absent' ? 'non atteint' : 'à confirmer'}${capped}`);
  }
  if (unproven > 0) parts.push(`${plural(unproven, 'critère', 'critères')} sans citation retrouvée dans le CV`);
  if (unassessed > 0) parts.push(`${plural(unassessed, 'critère non évalué', 'critères non évalués')}`);
  if (gatesToCheck > 0) parts.push(`${plural(gatesToCheck, 'critère éliminatoire', 'critères éliminatoires')} à vérifier`);
  const splitCount = rubric.criteria.filter((c) => c.judgements).length;
  if (splitCount > 0) {
    parts.push(`${plural(splitCount, 'critère jugé', 'critères jugés')} différemment d’un jugement à l’autre`);
  }
  const gap = scoreDivergence(rubric, modelScore);
  if (gap !== null) {
    parts.push(`le modèle proposait ${Math.round(modelScore as number)}, soit ${gap} points d’écart avec le calcul, à relire`);
  }
  if (parts.length === 0) return null;
  return `Calcul sur le barème : ${parts.join(' ; ')}.`;
}
