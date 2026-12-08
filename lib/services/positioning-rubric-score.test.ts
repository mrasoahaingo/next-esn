import { describe, expect, it } from 'vitest';
import { positioningSkillMatchesSchema, type JobPostingAnalysis, type PositioningSkillMatch } from '@/lib/schema';
import {
  applyRecruiterVerdict,
  capConfidence,
  computeRubricScore,
  criterionState,
  hasScoringRubric,
  mergeSkillJudgements,
  resetRecruiterVerdicts,
  rubricConfidenceNote,
  scoreDivergence,
} from '@/lib/services/positioning-rubric-score';

type KeyPoint = JobPostingAnalysis['keyPoints'][number];

const kp = (id: string, over: Partial<KeyPoint> = {}): KeyPoint => ({
  id,
  label: id,
  aspect: 'technical',
  canonicalSkillKey: undefined,
  category: 'Technique',
  importanceRank: 1,
  roleInMission: '',
  requirementTier: 'must_have',
  importanceWeight: undefined,
  evidenceTypeExpected: undefined,
  valueSought: undefined,
  scoringRubricHint: undefined,
  ...over,
});

const match = (keyPointId: string, over: Partial<PositioningSkillMatch> = {}): PositioningSkillMatch => ({
  skill: keyPointId,
  keyPointId,
  category: 'Technique',
  relevance: 'strong',
  comment: '',
  note: '',
  evidenceQuote: 'citation',
  evidenceStatus: 'verified',
  evidenceKind: 'practised',
  ...over,
});

const KEY_POINTS: KeyPoint[] = [
  kp('site', { requirementTier: 'hard_constraint', aspect: 'constraints' }),
  kp('java', { importanceWeight: 0.4 }),
  kp('lead', { importanceWeight: 0.3 }),
  kp('postgres', { importanceWeight: 0.2, requirementTier: 'should_have' }),
  kp('kotlin', { importanceWeight: 0.1, requirementTier: 'nice_to_have' }),
];

describe('computeRubricScore', () => {
  it('additionne les points des critères pondérés', () => {
    const rubric = computeRubricScore({
      keyPoints: KEY_POINTS,
      skillMatches: [
        match('site', { evidenceKind: 'mentioned' }),
        match('java'),
        match('lead', { relevance: 'partial' }),
        match('postgres', { evidenceKind: 'mentioned' }),
        match('kotlin', { relevance: 'missing', evidenceStatus: 'none' }),
      ],
    });
    expect(rubric.method).toBe('rubric');
    // 40 + 30 × 0,5 + 20 × 0,5 + 0
    expect(rubric.score).toBe(65);
    expect(rubric.decision).toBe('presentable');
    expect(rubric.coverage).toBe(1);
    expect(rubric.criteria.map((c) => [c.keyPointId, c.verdict, c.points, c.maxPoints])).toEqual([
      ['site', 'proven', 0, 0],
      ['java', 'proven', 40, 40],
      ['lead', 'partial', 15, 30],
      ['postgres', 'mentioned', 10, 20],
      ['kotlin', 'absent', 0, 10],
    ]);
  });

  it('ne donne aucun point sans citation retrouvée, même jugé « strong »', () => {
    const rubric = computeRubricScore({
      keyPoints: KEY_POINTS,
      skillMatches: [
        match('site', { evidenceKind: 'mentioned' }),
        match('java', { evidenceStatus: 'rejected', evidenceKind: undefined }),
        match('lead'),
        match('postgres'),
        match('kotlin'),
      ],
    });
    expect(rubric.criteria.find((c) => c.keyPointId === 'java')).toMatchObject({ verdict: 'unproven', points: 0 });
    expect(rubric.score).toBe(60);
  });

  it('une mention suffit pour un critère de contrainte', () => {
    const rubric = computeRubricScore({
      keyPoints: [kp('anglais', { aspect: 'other', importanceWeight: 1 })],
      skillMatches: [match('anglais', { evidenceKind: 'mentioned' })],
    });
    expect(rubric.score).toBe(100);
  });

  it('un éliminatoire non prouvé met la décision à vérifier sans toucher au score', () => {
    const rubric = computeRubricScore({
      keyPoints: KEY_POINTS,
      skillMatches: [match('site', { relevance: 'missing', evidenceStatus: 'none' }), match('java'), match('lead'), match('postgres'), match('kotlin')],
    });
    expect(rubric.score).toBe(100);
    expect(rubric.decision).toBe('to_check');
  });

  it('retombe sur des poids par niveau quand un poids manque', () => {
    const rubric = computeRubricScore({
      keyPoints: [kp('a', { importanceWeight: 0.9 }), kp('b', { requirementTier: 'nice_to_have' })],
      skillMatches: [match('a'), match('b', { relevance: 'missing' })],
    });
    // must_have 3, nice_to_have 1 → 75 / 25
    expect(rubric.score).toBe(75);
  });

  it('rattache par libellé identique quand le modèle a oublié keyPointId', () => {
    const rubric = computeRubricScore({
      keyPoints: [kp('java-17', { label: 'Java 17', importanceWeight: 1 })],
      skillMatches: [match('', { keyPointId: undefined, skill: 'java 17' })],
    });
    expect(rubric.score).toBe(100);
  });

  it('prend la meilleure entrée quand un critère en a plusieurs', () => {
    const rubric = computeRubricScore({
      keyPoints: [kp('java', { importanceWeight: 1 })],
      skillMatches: [match('java', { relevance: 'partial' }), match('java')],
    });
    expect(rubric.score).toBe(100);
  });

  it('ignore les points clés sans niveau ni poids : du contexte, pas des critères', () => {
    const context = kp('remuneration', { requirementTier: undefined, aspect: 'context_client' });
    const rubric = computeRubricScore({
      keyPoints: [kp('java', { importanceWeight: 1 }), context],
      skillMatches: [match('java'), match('remuneration', { relevance: 'missing', evidenceStatus: 'none' })],
    });
    expect(rubric.score).toBe(100);
    expect(rubric.criteria.map((c) => c.keyPointId)).toEqual(['java']);
    // Un ancien barème, tout à plat, n'est pas un barème de score.
    expect(computeRubricScore({ keyPoints: [context, kp('culture', { requirementTier: undefined })], skillMatches: [] })).toEqual({
      method: 'model',
      reason: 'no_rubric',
      criteria: [],
    });
  });

  it('garde le score du modèle sans critère pondérable', () => {
    expect(computeRubricScore({ keyPoints: [], skillMatches: [match('java')] })).toEqual({ method: 'model', reason: 'no_rubric', criteria: [] });
    expect(computeRubricScore({ keyPoints: null, skillMatches: null }).method).toBe('model');
    expect(computeRubricScore({ keyPoints: [kp('site', { requirementTier: 'hard_constraint' })], skillMatches: [] }).reason).toBe('no_rubric');
  });

  it('garde le score du modèle quand trop peu du barème a été évalué', () => {
    const rubric = computeRubricScore({ keyPoints: KEY_POINTS, skillMatches: [match('java')] });
    expect(rubric).toMatchObject({ method: 'model', reason: 'low_coverage', coverage: 0.4 });
    expect(rubric.score).toBeUndefined();
    expect(rubric.criteria.filter((c) => c.verdict === 'unassessed')).toHaveLength(4);
  });
});

describe('capConfidence', () => {
  const full = computeRubricScore({
    keyPoints: KEY_POINTS,
    skillMatches: [match('site', { evidenceKind: 'mentioned' }), match('java'), match('lead'), match('postgres'), match('kotlin')],
  });
  const shaky = computeRubricScore({
    keyPoints: KEY_POINTS,
    skillMatches: [match('site', { evidenceKind: 'mentioned' }), match('java', { evidenceStatus: 'rejected' }), match('lead'), match('postgres'), match('kotlin')],
  });
  const thin = computeRubricScore({
    keyPoints: KEY_POINTS,
    skillMatches: [match('site', { evidenceKind: 'mentioned' }), match('java'), match('lead')],
  });

  it('laisse la fiabilité du modèle quand tout est prouvé', () => {
    expect(capConfidence('high', full)).toBe('high');
    expect(capConfidence('low', full)).toBe('low');
    expect(rubricConfidenceNote(full)).toBeNull();
  });

  it('plafonne à moyenne dès qu’un critère n’est pas prouvé', () => {
    expect(capConfidence('high', shaky)).toBe('medium');
    expect(capConfidence(undefined, shaky)).toBe('medium');
    expect(rubricConfidenceNote(shaky)).toBe('Calcul sur le barème : 1 critère sans citation retrouvée dans le CV.');
  });

  it('plafonne à faible quand la couverture est mince', () => {
    expect(thin).toMatchObject({ method: 'rubric', coverage: 0.7 });
    expect(capConfidence('high', thin)).toBe('low');
    expect(rubricConfidenceNote(thin)).toBe('Calcul sur le barème : 2 critères non évalués.');
  });

  it('signale un grand écart avec le score du modèle sans changer le score', () => {
    expect(full.score).toBe(100);
    expect(scoreDivergence(full, 95)).toBeNull();
    expect(scoreDivergence(full, 80)).toBe(20);
    expect(capConfidence('high', full, 95)).toBe('high');
    expect(capConfidence('high', full, 60)).toBe('medium');
    expect(capConfidence('low', full, 60)).toBe('low');
    expect(rubricConfidenceNote(full, 60)).toBe(
      'Calcul sur le barème : le modèle proposait 60, soit 40 points d’écart avec le calcul, à relire.',
    );
    expect(scoreDivergence(computeRubricScore({ keyPoints: [], skillMatches: [] }), 10)).toBeNull();
  });

  it('ne touche à rien quand le barème n’a pas servi', () => {
    const fallback = computeRubricScore({ keyPoints: [], skillMatches: [] });
    expect(capConfidence('high', fallback)).toBe('high');
    expect(capConfidence(undefined, null)).toBeUndefined();
    expect(rubricConfidenceNote(fallback)).toBeNull();
  });
});

describe('corrections du recruteur (phase 16)', () => {
  const base = computeRubricScore({
    keyPoints: KEY_POINTS,
    skillMatches: [
      match('site', { relevance: 'missing', evidenceStatus: 'none' }),
      match('java'),
      match('lead', { relevance: 'partial' }),
      match('postgres', { relevance: 'partial', evidenceKind: 'mentioned' }),
      match('kotlin', { relevance: 'missing', evidenceStatus: 'none' }),
    ],
  });
  const find = (rubric: typeof base, id: string) => rubric.criteria.find((c) => c.keyPointId === id)!;

  it('donne la position de chaque critère d’après l’analyse', () => {
    // 40 + 15 + 20 × 0,25 + 0
    expect(base.score).toBe(60);
    expect(base.criteria.map((c) => criterionState(c))).toEqual(['partial', 'proven', 'partial', 'partial', 'absent']);
    expect(base.decision).toBe('to_check');
  });

  it('recalcule les points, le score et la décision', () => {
    const fixed = applyRecruiterVerdict(applyRecruiterVerdict(base, 'lead', 'proven'), 'site', 'proven');
    expect(find(fixed, 'lead')).toMatchObject({ recruiterVerdict: 'proven', computedFactor: 0.5, factor: 1, points: 30, verdict: 'partial' });
    expect(fixed.score).toBe(75);
    expect(fixed.decision).toBe('presentable');
    // L'entrée n'est pas modifiée.
    expect(find(base, 'lead').recruiterVerdict).toBeUndefined();
  });

  it('écarte le profil quand le recruteur dit un éliminatoire non satisfait', () => {
    const blocked = applyRecruiterVerdict(base, 'site', 'absent');
    expect(blocked.decision).toBe('blocked');
    expect(blocked.score).toBe(60);
    expect(find(blocked, 'site').points).toBe(0);
  });

  it('revient à l’analyse quand on choisit sa position, ou avec null', () => {
    const corrected = applyRecruiterVerdict(base, 'postgres', 'proven');
    expect(find(corrected, 'postgres').points).toBe(20);
    const back = applyRecruiterVerdict(corrected, 'postgres', 'partial');
    expect(find(back, 'postgres')).toEqual(find(base, 'postgres'));
    expect(applyRecruiterVerdict(corrected, 'postgres', null)).toEqual(base);
  });

  it('retire toutes les corrections d’un coup', () => {
    const many = applyRecruiterVerdict(applyRecruiterVerdict(base, 'kotlin', 'proven'), 'java', 'absent');
    expect(many.score).toBe(30);
    expect(resetRecruiterVerdicts(many)).toEqual(base);
  });

  it('ne touche pas une analyse dont le score vient du modèle', () => {
    const fallback = computeRubricScore({ keyPoints: [], skillMatches: [] });
    expect(applyRecruiterVerdict(fallback, 'java', 'proven')).toBe(fallback);
  });
});

describe('plusieurs jugements : entrées du médian, points moyennés', () => {
  const keyPoints = [kp('java', { importanceWeight: 0.6 }), kp('lead', { importanceWeight: 0.4 })];
  const a = [match('java', { comment: 'A' }), match('lead', { relevance: 'partial', comment: 'A' }), match('', { keyPointId: undefined, skill: 'Oracle', comment: 'hors barème A' })];
  const b = [match('java', { relevance: 'partial', comment: 'B' }), match('lead', { relevance: 'partial', comment: 'B' })];
  const c = [match('java', { comment: 'C' }), match('lead', { relevance: 'missing', evidenceStatus: 'none', comment: 'C' }), match('', { keyPointId: undefined, skill: 'Cobol', comment: 'hors barème C' })];

  it('affiche, critère par critère, les entrées du jugement médian et moyenne les points', () => {
    const merged = mergeSkillJudgements({ keyPoints, judgements: [a, b, c] });
    // java : fort, partiel, fort → entrée du premier jugement fort ; lead : partiel, partiel, absent → partiel
    expect(merged.skillMatches.map((m) => [m.skill, m.relevance, m.comment])).toEqual([
      ['java', 'strong', 'A'],
      ['lead', 'partial', 'A'],
      ['Oracle', 'strong', 'hors barème A'],
    ]);
    expect(merged.splits.java.verdicts).toEqual(['proven', 'partial', 'proven']);
    expect(merged.splits.java.factor).toBeCloseTo(2.5 / 3);
    expect(merged.splits.lead.verdicts).toEqual(['partial', 'partial', 'absent']);
    expect(merged.splits.lead.factor).toBeCloseTo(1 / 3);
    const rubric = computeRubricScore({ keyPoints, skillMatches: merged.skillMatches, judgementSplits: merged.splits });
    // 60 × 2,5/3 + 40 × 1/3 = 50 + 13,3
    expect(rubric.score).toBe(63);
    expect(rubric.criteria.map((cr) => [cr.verdict, cr.points, cr.judgements])).toEqual([
      ['proven', 50, ['proven', 'partial', 'proven']],
      ['partial', 13.3, ['partial', 'partial', 'absent']],
    ]);
  });

  it('ne fait plus de marche quand deux jugements sur trois disent « partiel »', () => {
    const merged = mergeSkillJudgements({ keyPoints: [kp('java', { importanceWeight: 1 })], judgements: [b, b.map((m) => ({ ...m })), a] });
    const rubric = computeRubricScore({ keyPoints: [kp('java', { importanceWeight: 1 })], skillMatches: merged.skillMatches, judgementSplits: merged.splits });
    // partiel, partiel, fort : 67 points, ni 50 ni 100 ; le verdict affiché est celui du médian.
    expect(rubric.score).toBe(67);
    expect(rubric.criteria[0]).toMatchObject({ verdict: 'partial', judgements: ['partial', 'partial', 'proven'] });
    expect(criterionState(rubric.criteria[0])).toBe('partial');
  });

  it('avec deux jugements, garde le plus bas ; avec un seul, celui-là', () => {
    const two = mergeSkillJudgements({ keyPoints, judgements: [a, b] });
    expect(two.skillMatches.map((m) => [m.skill, m.relevance, m.comment])).toEqual([
      ['java', 'partial', 'B'],
      ['lead', 'partial', 'A'],
      ['Oracle', 'strong', 'hors barème A'],
    ]);
    expect(mergeSkillJudgements({ keyPoints, judgements: [b] })).toEqual({ skillMatches: b, splits: {} });
    expect(mergeSkillJudgements({ keyPoints, judgements: [] })).toEqual({ skillMatches: [], splits: {} });
  });

  it('ne note pas de partage quand les jugements s’accordent', () => {
    const merged = mergeSkillJudgements({ keyPoints, judgements: [b, b.map((m) => ({ ...m })), b.map((m) => ({ ...m }))] });
    expect(merged.splits).toEqual({});
    const rubric = computeRubricScore({ keyPoints, skillMatches: merged.skillMatches, judgementSplits: merged.splits });
    expect(rubric.criteria.every((cr) => cr.judgements === undefined)).toBe(true);
  });

  it('plafonne la fiabilité quand une bonne part du poids est jugée différemment', () => {
    const merged = mergeSkillJudgements({ keyPoints, judgements: [a, b, c] });
    const rubric = computeRubricScore({ keyPoints, skillMatches: merged.skillMatches, judgementSplits: merged.splits });
    expect(capConfidence('high', rubric)).toBe('medium');
    expect(rubricConfidenceNote(rubric)).toBe('Calcul sur le barème : 2 critères jugés différemment d’un jugement à l’autre.');
  });

  it('dit si une mission a un barème de score', () => {
    expect(hasScoringRubric(keyPoints)).toBe(true);
    expect(hasScoringRubric([kp('site', { requirementTier: 'hard_constraint' })])).toBe(false);
    expect(hasScoringRubric([kp('contexte', { requirementTier: undefined })])).toBe(false);
    expect(hasScoringRubric(null)).toBe(false);
  });
});

describe('schéma de la branche « compétences »', () => {
  it('accepte une entrée sans note', () => {
    const parsed = positioningSkillMatchesSchema.safeParse({
      skillMatches: [{ skill: 'NestJS', keyPointId: 'nestjs', category: 'Backend', relevance: 'missing', comment: 'Non mentionné.', evidenceQuote: 'NO_EVIDENCE' }],
    });
    expect(parsed.success).toBe(true);
    expect(parsed.success && parsed.data.skillMatches[0].note).toBe('');
  });
});
