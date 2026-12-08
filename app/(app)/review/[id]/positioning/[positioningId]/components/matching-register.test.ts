import { describe, expect, it } from 'vitest';
import type { ExtractedCV, JobPostingAnalysis, PositioningSkillMatch } from '@/lib/schema';
import { applyRecruiterVerdict, computeRubricScore } from '@/lib/services/positioning-rubric-score';
import {
  buildRegisterRows,
  buildRegisterSegments,
  countRegisterCorrections,
  formatRegisterPoints,
  locateEvidenceContext,
  registerStateLabel,
} from './matching-register';

type KeyPoint = JobPostingAnalysis['keyPoints'][number];

const kp = (id: string, over: Partial<KeyPoint> = {}): KeyPoint =>
  ({ id, label: id, aspect: 'technical', category: 'Technique', importanceRank: 1, roleInMission: '', requirementTier: 'must_have', ...over }) as KeyPoint;

const match = (keyPointId: string, over: Partial<PositioningSkillMatch> = {}): PositioningSkillMatch => ({
  skill: keyPointId,
  keyPointId,
  category: 'Technique',
  relevance: 'strong',
  comment: `Commentaire ${keyPointId}`,
  note: '',
  evidenceQuote: 'Bus d’événements Kafka.',
  evidenceStatus: 'verified',
  evidenceKind: 'practised',
  evidenceOrigin: 'Assurances Mérival, Référente technique',
  evidenceMonths: 70,
  ...over,
});

const CV = {
  experiences: [
    {
      role: 'Référente technique',
      company: 'Assurances Mérival',
      startDate: '03/2021',
      isCurrent: true,
      description: ['Microservices Java 17.', 'Refonte du calcul de prime.', 'Bus d’événements Kafka.', 'Référente de 3 développeurs.', 'Déploiements GitLab CI.'],
    },
  ],
} as unknown as ExtractedCV;

const KEY_POINTS = [
  kp('site', { label: 'Sur site à Lyon', requirementTier: 'hard_constraint', aspect: 'constraints', valueSought: 'Lyon, 3 jours par semaine' }),
  kp('kafka', { label: 'Kafka', importanceWeight: 0.6, valueSought: 'Mise en place, pas seulement l’usage' }),
  kp('postgres', { label: 'PostgreSQL', importanceWeight: 0.4, requirementTier: 'should_have', roleInMission: 'Base du moteur' }),
];

const SKILLS = [
  match('site', { relevance: 'missing', evidenceQuote: 'NO_EVIDENCE', evidenceStatus: 'none', evidenceKind: undefined, evidenceOrigin: undefined, evidenceMonths: undefined }),
  match('kafka'),
  match('postgres', { evidenceQuote: 'PostgreSQL', evidenceKind: 'mentioned', evidenceOrigin: 'Liste de compétences', evidenceMonths: undefined }),
];

const rubric = computeRubricScore({ keyPoints: KEY_POINTS, skillMatches: SKILLS });

describe('buildRegisterRows', () => {
  const rows = buildRegisterRows({ rubric, skillMatches: SKILLS, keyPoints: KEY_POINTS, cv: CV });

  it('rend une ligne par critère, éliminatoires d’abord', () => {
    expect(rows.map((r) => [r.label, r.tierLabel, r.state, r.points, r.maxPoints])).toEqual([
      ['Sur site à Lyon', 'Éliminatoire', 'partial', 0, 0],
      ['Kafka', 'Indispensable', 'proven', 60, 60],
      ['PostgreSQL', 'Souhaité', 'partial', 20, 40],
    ]);
  });

  it('dit ce que la mission demande et ce que l’analyse nuance', () => {
    expect(rows[0]).toMatchObject({ sought: 'Lyon, 3 jours par semaine', isGate: true, nuance: 'Le CV n’en dit rien', evidences: [] });
    expect(rows[1]).toMatchObject({ sought: 'Mise en place, pas seulement l’usage', nuance: null, comment: 'Commentaire kafka' });
    expect(rows[2]).toMatchObject({ sought: 'Base du moteur', nuance: 'Mentionné, sans expérience qui le montre : moitié des points' });
  });

  it('montre la preuve avec son origine, ce qu’elle vaut et ses lignes voisines', () => {
    expect(rows[1].evidences).toEqual([
      {
        quote: 'Bus d’événements Kafka.',
        origin: 'Assurances Mérival, Référente technique',
        kind: 'Pratiqué, 5 ans 10 mois',
        repaired: false,
        context: {
          title: 'Assurances Mérival · Référente technique · 03/2021 → aujourd’hui',
          lines: [
            { text: 'Refonte du calcul de prime.', cited: false },
            { text: 'Bus d’événements Kafka.', cited: true },
            { text: 'Référente de 3 développeurs.', cited: false },
          ],
        },
      },
    ]);
    expect(rows[2].evidences[0]).toMatchObject({ kind: 'Mentionné, sans expérience qui le montre', context: null });
  });

  it('trace une correction du recruteur', () => {
    const corrected = applyRecruiterVerdict(rubric, 'postgres', 'proven');
    const row = buildRegisterRows({ rubric: corrected, skillMatches: SKILLS })[2];
    expect(row).toMatchObject({ state: 'proven', corrected: true, points: 40, nuance: 'Corrigé par vous · l’analyse disait « Mentionné »' });
    expect(countRegisterCorrections(corrected)).toBe(1);
    expect(countRegisterCorrections(rubric)).toBe(0);
  });

  it('dit quand les jugements de l’analyse étaient partagés', () => {
    const split = computeRubricScore({
      keyPoints: KEY_POINTS,
      skillMatches: SKILLS,
      judgementSplits: {
        kafka: { verdicts: ['proven', 'partial', 'proven'], factor: 2.5 / 3 },
        postgres: { verdicts: ['mentioned', 'absent', 'mentioned'], factor: 1 / 3 },
      },
    });
    const rows = buildRegisterRows({ rubric: split, skillMatches: SKILLS });
    expect(rows[1]).toMatchObject({ nuance: 'Jugements partagés (prouvé, partiel, prouvé) : points moyennés', points: 50, state: 'partial' });
    expect(rows[2].nuance).toBe(
      'Mentionné, sans expérience qui le montre : moitié des points · Jugements partagés (mentionné, absent, mentionné) : points moyennés',
    );
    expect(rows[0].nuance).toBe('Le CV n’en dit rien');
  });

  it('ne rend rien quand le barème n’a pas servi', () => {
    expect(buildRegisterRows({ rubric: null, skillMatches: SKILLS })).toEqual([]);
    expect(buildRegisterRows({ rubric: { method: 'model', reason: 'no_rubric', criteria: [] }, skillMatches: SKILLS })).toEqual([]);
    expect(buildRegisterSegments(undefined)).toEqual([]);
  });
});

describe('ligne du niveau attendu', () => {
  const levelKp = kp('expertise-level', { label: 'Niveau attendu : senior', requirementTier: 'hard_constraint', aspect: 'other', valueSought: 'Développeur back-end senior · 6 ans d’expérience au minimum' });
  const keyPoints = [levelKp, ...KEY_POINTS];
  const levelEntry = (over: Partial<PositioningSkillMatch> = {}) => match('expertise-level', { skill: 'Niveau attendu : senior', evidenceQuote: 'Référente de 3 développeurs.', ...over });

  it('se lit comme un niveau', () => {
    const rubric = computeRubricScore({ keyPoints, skillMatches: [levelEntry({ relevance: 'partial' }), ...SKILLS] });
    const row = buildRegisterRows({ rubric, skillMatches: [levelEntry({ relevance: 'partial' }), ...SKILLS], keyPoints })[0];
    expect(row).toMatchObject({
      label: 'Niveau attendu : senior',
      tierLabel: 'Niveau',
      isLevel: true,
      isGate: true,
      state: 'partial',
      sought: 'Développeur back-end senior · 6 ans d’expérience au minimum',
      nuance: 'Le CV ne montre pas tout le niveau attendu : à confirmer, sans effet sur le score',
    });
    expect(registerStateLabel('proven', true, true)).toBe('Atteint');
    expect(registerStateLabel('partial', true, true)).toBe('À confirmer');
    expect(registerStateLabel('absent', true, true)).toBe('Non atteint');
  });

  it('explique un niveau tenu mais sous le minimum d’années', () => {
    const skills = [levelEntry(), ...SKILLS];
    const rubric = computeRubricScore({ keyPoints, skillMatches: skills, level: { candidateYears: 5, requiredYears: 6 } });
    expect(buildRegisterRows({ rubric, skillMatches: skills, keyPoints })[0].nuance).toBe(
      '5 ans d’expérience pour 6 demandés : niveau à confirmer',
    );
  });

  it('trace la correction du recruteur sur le niveau', () => {
    const skills = [levelEntry({ relevance: 'missing', evidenceQuote: 'NO_EVIDENCE', evidenceStatus: 'none' }), ...SKILLS];
    const rubric = computeRubricScore({ keyPoints, skillMatches: skills });
    expect(buildRegisterRows({ rubric, skillMatches: skills, keyPoints })[0].nuance).toBe(
      'Nettement sous le niveau attendu : le score ne dépasse pas 39',
    );
    const corrected = applyRecruiterVerdict(rubric, 'expertise-level', 'partial');
    expect(buildRegisterRows({ rubric: corrected, skillMatches: skills, keyPoints })[0].nuance).toBe(
      'Corrigé par vous · l’analyse disait « Non atteint »',
    );
    const refused = applyRecruiterVerdict(computeRubricScore({ keyPoints, skillMatches: [levelEntry(), ...SKILLS] }), 'expertise-level', 'absent');
    expect(buildRegisterRows({ rubric: refused, skillMatches: [levelEntry(), ...SKILLS], keyPoints })[0].nuance).toBe(
      'Corrigé par vous · l’analyse disait « Atteint » · le score ne dépasse pas 39',
    );
  });
});

describe('buildRegisterSegments', () => {
  it('rend un segment par critère pondéré, large comme son poids', () => {
    expect(buildRegisterSegments(rubric).map((s) => [s.label, s.widthPercent, s.factor, s.state])).toEqual([
      ['Kafka', 60, 1, 'proven'],
      ['PostgreSQL', 40, 0.5, 'partial'],
    ]);
  });
});

describe('libellés', () => {
  it('nomme les positions, autrement pour un éliminatoire', () => {
    expect(registerStateLabel('partial', false)).toBe('Partiel');
    expect(registerStateLabel('partial', true)).toBe('À vérifier');
    expect(registerStateLabel('absent', true)).toBe('Non satisfait');
  });

  it('écrit les points à la française', () => {
    expect(formatRegisterPoints(9)).toBe('9');
    expect(formatRegisterPoints(2.5)).toBe('2,5');
  });

  it('ne trouve pas de contexte hors expérience', () => {
    expect(locateEvidenceContext(CV, 'PostgreSQL')).toBeNull();
    expect(locateEvidenceContext(null, 'Bus d’événements Kafka.')).toBeNull();
  });
});
