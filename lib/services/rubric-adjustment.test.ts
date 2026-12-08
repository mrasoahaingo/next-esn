import { describe, expect, it } from 'vitest';
import type { JobPostingAnalysis } from '@/lib/schema';
import {
  applyRubricAdjustment,
  defaultDraftPoints,
  initialRubricDraft,
  rubricAdjustmentChanges,
  rubricDraftAdjustments,
  rubricDraftError,
  rubricDraftTotal,
} from '@/lib/services/rubric-adjustment';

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
  importanceWeight: 0.25,
  evidenceTypeExpected: undefined,
  valueSought: undefined,
  scoringRubricHint: undefined,
  ...over,
});

const base = [
  kp('a', { importanceWeight: 0.4 }),
  kp('b', { importanceWeight: 0.3 }),
  kp('c', { importanceWeight: 0.2, requirementTier: 'should_have' }),
  kp('d', { importanceWeight: 0.1, requirementTier: 'nice_to_have' }),
  kp('lyon', { requirementTier: 'hard_constraint', importanceWeight: undefined }),
];
const weights = (keyPoints: KeyPoint[]): Record<string, number | undefined> =>
  Object.fromEntries(keyPoints.map((point) => [point.id, point.importanceWeight]));

describe('applyRubricAdjustment', () => {
  it('sans ajustement, rien ne bouge', () => {
    const out = applyRubricAdjustment(base, []);
    expect(weights(out)).toEqual({ a: 0.4, b: 0.3, c: 0.2, d: 0.1, lyon: undefined });
    expect(rubricAdjustmentChanges(base, out)).toBe(false);
  });

  it('les points saisis sont ramenés à 100', () => {
    // 60 + 30 + 20 + 10 = 120 points saisis.
    const out = applyRubricAdjustment(base, [{ id: 'a', requirementTier: 'must_have', weightPoints: 60 }]);
    expect(weights(out)).toEqual({ a: 0.5, b: 0.25, c: 0.167, d: 0.083, lyon: undefined });
    expect(rubricAdjustmentChanges(base, out)).toBe(true);
  });

  it('un critère passé en bloquant perd son poids, les autres se partagent le score', () => {
    const out = applyRubricAdjustment(base, [{ id: 'a', requirementTier: 'hard_constraint', weightPoints: 40 }]);
    expect(out[0]).toMatchObject({ requirementTier: 'hard_constraint', importanceWeight: undefined });
    expect(weights(out)).toMatchObject({ b: 0.5, c: 0.333, d: 0.167 });
  });

  it('un bloquant passé en pondéré prend les points saisis, sinon la moyenne des autres', () => {
    const typed = applyRubricAdjustment(base, [{ id: 'lyon', requirementTier: 'must_have', weightPoints: 25 }]);
    expect(typed[4]).toMatchObject({ requirementTier: 'must_have', importanceWeight: 0.2 });
    const untyped = applyRubricAdjustment(base, [{ id: 'lyon', requirementTier: 'should_have' }]);
    // Moyenne des quatre autres : 0,25 ; total 1,25.
    expect(untyped[4]).toMatchObject({ requirementTier: 'should_have', importanceWeight: 0.2 });
  });

  it('changer seulement le niveau d’exigence garde les parts', () => {
    const out = applyRubricAdjustment(base, [{ id: 'c', requirementTier: 'must_have', weightPoints: 20 }]);
    expect(out[2].requirementTier).toBe('must_have');
    expect(weights(out)).toEqual({ a: 0.4, b: 0.3, c: 0.2, d: 0.1, lyon: undefined });
    expect(rubricAdjustmentChanges(base, out)).toBe(true);
  });

  it('des poids qui ne faisaient pas 1 sont ramenés à 1 sans compter comme un changement', () => {
    const loose = base.map((point) => (point.id === 'a' ? { ...point, importanceWeight: 0.44 } : point));
    const out = applyRubricAdjustment(loose, []);
    const total = out.reduce((sum, point) => sum + (point.importanceWeight ?? 0), 0);
    expect(total).toBeCloseTo(1, 2);
    expect(rubricAdjustmentChanges(loose, out)).toBe(false);
  });

  it('un point de contexte (ni niveau ni poids) n’entre pas dans le barème tout seul', () => {
    const context = kp('salaire', { requirementTier: undefined, importanceWeight: undefined });
    const out = applyRubricAdjustment(
      [...base, context],
      [{ id: 'a', requirementTier: 'must_have', weightPoints: 40 }],
    );
    expect(out[5]).toEqual(context);
  });

  it('des critères sans poids gardent la part que leur niveau leur donnait', () => {
    // Poids par défaut des niveaux : 3, 3, 2, 1 → 33, 33, 22 et 11 % du score.
    const untyped = base.map((point) => ({ ...point, importanceWeight: undefined }));
    const out = applyRubricAdjustment(untyped, [{ id: 'd', requirementTier: 'nice_to_have', weightPoints: 11 }]);
    expect(weights(out)).toEqual({ a: 0.334, b: 0.334, c: 0.222, d: 0.11, lyon: undefined });
    expect(rubricAdjustmentChanges(untyped, out)).toBe(false);
  });

  it('un identifiant inconnu est ignoré', () => {
    const out = applyRubricAdjustment(base, [{ id: 'zzz', requirementTier: 'must_have', weightPoints: 90 }]);
    expect(rubricAdjustmentChanges(base, out)).toBe(false);
  });
});

describe('saisie du barème', () => {
  const context = kp('salaire', { requirementTier: undefined, importanceWeight: undefined });
  const keyPoints = [...base, context];

  it('part du barème tel qu’il est, en points entiers', () => {
    expect(initialRubricDraft(keyPoints)).toEqual({
      a: { tier: 'must_have', points: '40' },
      b: { tier: 'must_have', points: '30' },
      c: { tier: 'should_have', points: '20' },
      d: { tier: 'nice_to_have', points: '10' },
      lyon: { tier: 'hard_constraint', points: '' },
      salaire: { tier: 'none', points: '' },
    });
    expect(rubricDraftTotal(initialRubricDraft(keyPoints))).toBe(100);
  });

  it('n’envoie que les lignes changées', () => {
    const draft = initialRubricDraft(keyPoints);
    expect(rubricDraftAdjustments(keyPoints, draft)).toEqual([]);
    const next = {
      ...draft,
      a: { tier: 'must_have' as const, points: '60' },
      c: { tier: 'hard_constraint' as const, points: '20' },
      lyon: { tier: 'should_have' as const, points: defaultDraftPoints(draft) },
    };
    expect(rubricDraftAdjustments(keyPoints, next)).toEqual([
      { id: 'a', requirementTier: 'must_have', weightPoints: 60 },
      { id: 'c', requirementTier: 'hard_constraint' },
      { id: 'lyon', requirementTier: 'should_have', weightPoints: 25 },
    ]);
    expect(rubricDraftTotal(next)).toBe(60 + 30 + 10 + 25);
  });

  it('une ligne remise à sa valeur de départ n’est plus un changement', () => {
    const draft = initialRubricDraft(keyPoints);
    const back = { ...draft, a: { tier: 'must_have' as const, points: '40' } };
    expect(rubricDraftAdjustments(keyPoints, back)).toEqual([]);
  });

  it('refuse une saisie sans critère pondéré ou avec des points hors bornes', () => {
    const draft = initialRubricDraft(keyPoints);
    expect(rubricDraftError(draft)).toBeNull();
    expect(rubricDraftError({ ...draft, a: { tier: 'must_have', points: '' } })).toContain('entre 1 et 100');
    expect(rubricDraftError({ ...draft, a: { tier: 'must_have', points: '0' } })).toContain('entre 1 et 100');
    expect(rubricDraftError({ ...draft, a: { tier: 'must_have', points: '140' } })).toContain('entre 1 et 100');
    const allGates = Object.fromEntries(
      Object.keys(draft).map((id) => [id, { tier: 'hard_constraint' as const, points: '' }]),
    );
    expect(rubricDraftError(allGates)).toContain('au moins un critère pondéré');
  });

  it('propose 10 points quand aucun critère n’est encore pondéré', () => {
    expect(defaultDraftPoints({ x: { tier: 'hard_constraint', points: '' } })).toBe('10');
  });
});
