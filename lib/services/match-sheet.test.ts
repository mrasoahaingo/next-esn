import { describe, expect, it } from 'vitest';
import type { ExtractedCV, JobPostingAnalysis, PositioningSkillMatch } from '@/lib/schema';
import { buildMatchSheet, formatMonthsFr } from '@/lib/services/match-sheet';
import { applyRecruiterVerdict, computeRubricScore } from '@/lib/services/positioning-rubric-score';

type KeyPoint = JobPostingAnalysis['keyPoints'][number];
const kp = (id: string, over: Partial<KeyPoint> = {}): KeyPoint =>
  ({ id, label: id, aspect: 'technical', category: 'Technique', importanceRank: 1, roleInMission: '', requirementTier: 'must_have', ...over }) as KeyPoint;
const match = (keyPointId: string, over: Partial<PositioningSkillMatch> = {}): PositioningSkillMatch => ({
  skill: keyPointId,
  keyPointId,
  category: 'Technique',
  relevance: 'strong',
  comment: '',
  note: '',
  evidenceQuote: `Citation ${keyPointId}.`,
  evidenceStatus: 'verified',
  evidenceKind: 'practised',
  evidenceOrigin: 'Radio France, Développeur back-end',
  evidenceMonths: 26,
  ...over,
});

const KEY_POINTS = [
  kp('expertise-level', { label: 'Niveau attendu : senior', requirementTier: 'hard_constraint', aspect: 'other', valueSought: 'Développeur back-end senior' }),
  kp('site', { label: 'Sur site à Lyon', requirementTier: 'hard_constraint', aspect: 'constraints', valueSought: 'Deux jours par semaine' }),
  kp('node', { label: 'Node.js et TypeScript', importanceWeight: 0.4, valueSought: '5 ans ou plus' }),
  kp('kafka', { label: 'Kafka', importanceWeight: 0.3 }),
  kp('postgres', { label: 'PostgreSQL', importanceWeight: 0.2, requirementTier: 'should_have' }),
  kp('nest', { label: 'NestJS', importanceWeight: 0.1, requirementTier: 'nice_to_have' }),
];
const SKILLS = [
  match('expertise-level', { relevance: 'partial', evidenceKind: 'practised' }),
  match('site', { relevance: 'missing', evidenceQuote: 'NO_EVIDENCE', evidenceStatus: 'none', evidenceKind: undefined, evidenceOrigin: undefined, evidenceMonths: undefined }),
  match('node', { evidenceQuote: 'Développement de **nouvelles** fonctionnalités   dans les BFF.' }),
  match('kafka', { relevance: 'partial' }),
  match('postgres', { evidenceKind: 'mentioned', evidenceOrigin: 'Liste de compétences', evidenceMonths: undefined, evidenceQuote: 'PostgreSQL' }),
  match('nest', { relevance: 'missing', evidenceQuote: 'NO_EVIDENCE', evidenceStatus: 'none' }),
];
const CV = { personalInfo: { firstName: 'Nadia', lastName: 'Benkacem', title: 'Développeuse back-end senior' } } as Partial<ExtractedCV>;
const rubric = computeRubricScore({ keyPoints: KEY_POINTS, skillMatches: SKILLS });
const build = (over: Partial<Parameters<typeof buildMatchSheet>[0]> = {}) =>
  buildMatchSheet({
    rubric,
    skillMatches: SKILLS,
    keyPoints: KEY_POINTS,
    cv: CV,
    mission: { title: 'Développeur back-end senior Node.js', company: 'Mutuelle Arvane' },
    showCandidateName: true,
    yearsOfExperience: '9 ans',
    date: new Date('2026-12-08T10:00:00Z'),
    ...over,
  });

describe('buildMatchSheet', () => {
  const sheet = build()!;

  it('porte l’en-tête de la mission et du candidat', () => {
    expect(sheet).toMatchObject({
      missionTitle: 'Développeur back-end senior Node.js',
      client: 'Mutuelle Arvane',
      candidateName: 'Nadia Benkacem',
      candidateHeadline: 'Développeuse back-end senior · 9 ans d’expérience',
      date: '8 décembre 2026',
    });
  });

  it('ne montre que les initiales quand le gabarit masque le nom', () => {
    expect(build({ showCandidateName: false })!.candidateName).toBe('N. B.');
  });

  it('met le niveau et les éliminatoires à part, avec leurs propres statuts', () => {
    expect(sheet.requirements.map((r) => [r.label, r.statusLabel, r.status])).toEqual([
      ['Niveau attendu : senior', 'À confirmer', 'to_confirm'],
      ['Sur site à Lyon', 'À confirmer', 'to_confirm'],
    ]);
    expect(sheet.requirements[1]).toMatchObject({ sought: 'Deux jours par semaine', proof: null });
  });

  it('liste les critères du plus lourd au plus léger, citation et origine en face', () => {
    expect(sheet.criteria.map((r) => [r.label, r.statusLabel])).toEqual([
      ['Node.js et TypeScript', 'Montré'],
      ['Kafka', 'En partie'],
      ['PostgreSQL', 'Mentionné'],
      ['NestJS', 'Non montré'],
    ]);
    expect(sheet.criteria[0]).toMatchObject({
      sought: '5 ans ou plus',
      proof: '«\u00a0Développement de nouvelles fonctionnalités dans les BFF.\u00a0»',
      proofSource: 'Radio France, Développeur back-end · 2 ans 2 mois',
    });
    // Une mention n'a pas de durée de pratique.
    expect(sheet.criteria[2].proofSource).toBe('Liste de compétences');
    expect(sheet.criteria[3]).toMatchObject({ proof: null, proofSource: null });
  });

  it('résume en quatre lignes au plus, sans score ni points', () => {
    expect(sheet.summary).toEqual([
      { label: 'Montré par le CV', items: ['Node.js et TypeScript'] },
      { label: 'Montré en partie', items: ['Kafka', 'PostgreSQL'] },
      { label: 'À confirmer avec le candidat', items: ['Niveau attendu : senior', 'Sur site à Lyon'] },
      { label: 'Non montré par le CV', items: ['NestJS'] },
    ]);
    expect(JSON.stringify(sheet)).not.toMatch(/score|points|\/ 100/i);
  });

  it('suit les corrections du recruteur', () => {
    const corrected = applyRecruiterVerdict(applyRecruiterVerdict(rubric, 'site', 'proven'), 'nest', 'proven');
    const fixed = build({ rubric: corrected })!;
    expect(fixed.requirements[1]).toMatchObject({ statusLabel: 'Confirmé', status: 'shown', proof: 'Confirmé par le recruteur' });
    expect(fixed.criteria[3]).toMatchObject({ statusLabel: 'Confirmé', proof: 'Confirmé par le recruteur' });
    expect(fixed.summary[0].items).toEqual(['Node.js et TypeScript', 'NestJS']);
  });

  it('dit « en partie » quand les jugements de l’analyse étaient partagés', () => {
    const split = computeRubricScore({
      keyPoints: KEY_POINTS,
      skillMatches: SKILLS,
      judgementSplits: { node: { verdicts: ['proven', 'partial', 'proven'], factor: 2.5 / 3 } },
    });
    expect(build({ rubric: split })!.criteria[0].statusLabel).toBe('En partie');
  });

  it('n’existe pas sans barème calculé', () => {
    expect(build({ rubric: null })).toBeNull();
    expect(build({ rubric: { method: 'model', reason: 'no_rubric', criteria: [] } })).toBeNull();
  });
});

describe('formatMonthsFr', () => {
  it('écrit une durée en années et mois', () => {
    expect(formatMonthsFr(70)).toBe('5 ans 10 mois');
    expect(formatMonthsFr(12)).toBe('1 an');
    expect(formatMonthsFr(8)).toBe('8 mois');
    expect(formatMonthsFr(0)).toBeNull();
    expect(formatMonthsFr(undefined)).toBeNull();
  });
});
