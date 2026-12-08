import { describe, expect, it } from 'vitest';
import {
  confidenceBadge,
  decisionBadge,
  experienceRelevanceBadge,
  formatCount,
  formatStrongSkillsCount,
  scoreMethodLine,
  skillRelevanceBadge,
} from './relevance-badge';

describe('skillRelevanceBadge', () => {
  it('donne un ton et un libellé par niveau, dans les deux vocabulaires du schéma', () => {
    expect(skillRelevanceBadge('strong')).toEqual({ label: 'Fort', tone: 'ok' });
    expect(skillRelevanceBadge('partial')).toEqual({ label: 'Partiel', tone: 'warn' });
    expect(skillRelevanceBadge('missing')).toEqual({ label: 'Manquant', tone: 'err' });
    expect(skillRelevanceBadge('high')).toEqual({ label: 'Fort', tone: 'ok' });
  });

  it('ne rend rien pour une valeur inconnue', () => {
    expect(skillRelevanceBadge(undefined)).toBeNull();
    expect(skillRelevanceBadge('maybe')).toBeNull();
  });
});

describe('experienceRelevanceBadge', () => {
  it('parle de pertinence, pas de présence', () => {
    expect(experienceRelevanceBadge('high')).toEqual({ label: 'Forte', tone: 'ok' });
    expect(experienceRelevanceBadge('medium')).toEqual({ label: 'Moyenne', tone: 'warn' });
    expect(experienceRelevanceBadge('low')).toEqual({ label: 'Faible', tone: 'err' });
    expect(experienceRelevanceBadge('')).toBeNull();
  });
});

describe('confidenceBadge', () => {
  it('suit les trois niveaux et retombe sur neutre', () => {
    expect(confidenceBadge('high')).toEqual({ label: 'Fiabilité élevée', tone: 'ok' });
    expect(confidenceBadge('medium')).toEqual({ label: 'Fiabilité moyenne', tone: 'warn' });
    expect(confidenceBadge('low')).toEqual({ label: 'Fiabilité faible', tone: 'err' });
    expect(confidenceBadge(undefined)).toEqual({ label: 'Fiabilité non évaluée', tone: 'neutral' });
    expect(confidenceBadge(null)).toEqual({ label: 'Fiabilité non évaluée', tone: 'neutral' });
  });
});

describe('formatStrongSkillsCount', () => {
  it('accorde « forte » et tait le compteur sans compétence', () => {
    expect(formatStrongSkillsCount({ strong: 12, total: 15 })).toBe('12 fortes sur 15');
    expect(formatStrongSkillsCount({ strong: 1, total: 3 })).toBe('1 forte sur 3');
    expect(formatStrongSkillsCount({ strong: 0, total: 2 })).toBe('0 forte sur 2');
    expect(formatStrongSkillsCount({ strong: 0, total: 0 })).toBeNull();
  });
});

describe('formatCount', () => {
  it('accorde le nom et gère le zéro', () => {
    expect(formatCount(1, 'lacune', 'lacunes')).toBe('1 lacune');
    expect(formatCount(3, 'lacune', 'lacunes')).toBe('3 lacunes');
    expect(formatCount(0, 'lacune', 'lacunes')).toBeNull();
    expect(formatCount(0, 'lacune', 'lacunes', 'Aucune')).toBe('Aucune');
  });
});

describe('scoreMethodLine (phase 15)', () => {
  const criterion = (over: Record<string, unknown>) => ({
    keyPointId: 'k',
    label: 'k',
    weight: 0.5,
    verdict: 'proven',
    factor: 1,
    points: 50,
    maxPoints: 50,
    ...over,
  });

  it('ne dit rien pour une analyse sans calcul', () => {
    expect(scoreMethodLine(undefined)).toBeNull();
    expect(scoreMethodLine(null)).toBeNull();
  });

  it('compte les critères prouvés et résume les éliminatoires', () => {
    const line = scoreMethodLine({
      method: 'rubric',
      score: 75,
      criteria: [
        criterion({ tier: 'hard_constraint', weight: 0, verdict: 'unproven', factor: 0 }),
        criterion({ tier: 'must_have' }),
        criterion({ tier: 'should_have', verdict: 'mentioned', factor: 0.5 }),
        criterion({ tier: 'should_have', verdict: 'absent', factor: 0 }),
      ],
    } as never);
    expect(line?.text).toBe('Calculé sur le barème de la mission : 2 critères sur 3 avec une preuve retrouvée dans le CV.');
    expect(line?.gates).toEqual({ label: '1 critère éliminatoire à vérifier', tone: 'warn' });
  });

  it('dit pourquoi le modèle a estimé le score', () => {
    expect(scoreMethodLine({ method: 'model', reason: 'no_rubric', criteria: [] })?.text).toBe(
      'Estimé par le modèle : la mission n’a pas de barème pondéré.',
    );
    expect(scoreMethodLine({ method: 'model', reason: 'low_coverage', coverage: 0.07, criteria: [] })?.text).toContain('7 % du barème');
  });
});

describe('decisionBadge (phase 16)', () => {
  it('nomme la décision des critères éliminatoires', () => {
    expect(decisionBadge('presentable')).toEqual({ label: 'Présentable', tone: 'ok' });
    expect(decisionBadge('to_check')).toEqual({ label: 'Présentable sous réserve', tone: 'warn' });
    expect(decisionBadge('blocked')).toEqual({ label: 'Écarté par le recruteur', tone: 'err' });
    expect(decisionBadge(undefined)).toBeNull();
  });

  it('signale un éliminatoire que le recruteur a dit non satisfait', () => {
    const line = scoreMethodLine({
      method: 'rubric',
      score: 50,
      decision: 'blocked',
      criteria: [
        { keyPointId: 'site', label: 'Sur site', tier: 'hard_constraint', weight: 0, verdict: 'absent', factor: 0, points: 0, maxPoints: 0, recruiterVerdict: 'absent', computedFactor: 0 },
        { keyPointId: 'java', label: 'Java', tier: 'must_have', weight: 1, verdict: 'partial', factor: 0.5, points: 50, maxPoints: 100 },
      ],
    });
    expect(line?.gates).toEqual({ label: '1 critère éliminatoire non satisfait', tone: 'err' });
  });
});

describe('score plafonné par le niveau', () => {
  it('le dit sous le score, sans compter le niveau parmi les éliminatoires', () => {
    const line = scoreMethodLine({
      method: 'rubric',
      score: 39,
      scoreBeforeCap: 84,
      decision: 'to_check',
      criteria: [
        { keyPointId: 'expertise-level', label: 'Niveau attendu : senior', tier: 'hard_constraint', level: true, weight: 0, verdict: 'absent', factor: 0, points: 0, maxPoints: 0 },
        { keyPointId: 'java', label: 'Java', tier: 'must_have', weight: 1, verdict: 'proven', factor: 0.84, points: 84, maxPoints: 100 },
      ],
    });
    expect(line?.text).toBe(
      'Calculé sur le barème de la mission : 1 critère sur 1 avec une preuve retrouvée dans le CV. Le barème donne 84 points ; le niveau attendu n’étant pas atteint, le score est plafonné à 39.',
    );
    expect(line?.gates).toBeNull();
  });
});
