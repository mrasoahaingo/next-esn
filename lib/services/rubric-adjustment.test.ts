import { describe, expect, it } from 'vitest';
import type { JobPostingAnalysis } from '@/lib/schema';
import { applyRubricAdjustment, rubricAdjustmentChanges } from '@/lib/services/rubric-adjustment';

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

  it('un identifiant inconnu est ignoré', () => {
    const out = applyRubricAdjustment(base, [{ id: 'zzz', requirementTier: 'must_have', weightPoints: 90 }]);
    expect(rubricAdjustmentChanges(base, out)).toBe(false);
  });
});
