import { describe, expect, it } from 'vitest';
import type { JobPostingAnalysis } from '@/lib/schema';
import {
  assessRubricSolidity,
  buildClientQuestionsMessage,
  clientQuestions,
} from '@/lib/services/rubric-solidity';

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
  importanceWeight: 0.2,
  evidenceTypeExpected: 'explicit',
  valueSought: `Pratique de ${id}`,
  scoringRubricHint: undefined,
  ...over,
});

const level = {
  interpretedBand: 'senior',
  statedLevel: 'Senior',
  minYearsHint: 5,
} as unknown as JobPostingAnalysis['expectedExpertiseLevel'];

const five = ['a', 'b', 'c', 'd', 'e'].map((id) => kp(id));
const gate = kp('lyon', { requirementTier: 'hard_constraint', importanceWeight: undefined, aspect: 'constraints' });
const longPosting = Array.from({ length: 200 }, () => 'mot').join(' ');

const codes = (jobAnalysis: Partial<JobPostingAnalysis>, jobDescription?: string): string[] =>
  (assessRubricSolidity({ jobAnalysis, jobDescription })?.issues ?? []).map((issue) => issue.code);

describe('assessRubricSolidity', () => {
  it('ne dit rien tant que la fiche n’est pas analysée', () => {
    expect(assessRubricSolidity({ jobAnalysis: null })).toBeNull();
    expect(assessRubricSolidity({ jobAnalysis: { keyPoints: [] } })).toBeNull();
  });

  it('solide : critères pondérés, un bloquant, un niveau', () => {
    const solidity = assessRubricSolidity({
      jobAnalysis: { keyPoints: [gate, ...five], expectedExpertiseLevel: level },
      jobDescription: longPosting,
    });
    expect(solidity).toEqual({ level: 'solid', issues: [] });
  });

  it('un seul signal léger reste « solide », et se lit comme remarque', () => {
    const solidity = assessRubricSolidity({ jobAnalysis: { keyPoints: five, expectedExpertiseLevel: level } });
    expect(solidity?.level).toBe('solid');
    expect(solidity?.issues.map((issue) => issue.code)).toEqual(['no_gate']);
  });

  it('deux signaux légers : à consolider', () => {
    const solidity = assessRubricSolidity({ jobAnalysis: { keyPoints: five } });
    expect(solidity?.level).toBe('fragile');
    expect(solidity?.issues.map((issue) => issue.code)).toEqual(['no_gate', 'level_unclear']);
  });

  it('un niveau « indéterminé » compte comme non précisé', () => {
    const unclear = { ...level, interpretedBand: 'unclear' } as JobPostingAnalysis['expectedExpertiseLevel'];
    expect(codes({ keyPoints: [gate, ...five], expectedExpertiseLevel: unclear })).toEqual(['level_unclear']);
  });

  it('trop pauvre : moins de cinq critères pondérés', () => {
    const solidity = assessRubricSolidity({
      jobAnalysis: { keyPoints: [gate, ...five.slice(0, 3)], expectedExpertiseLevel: level },
    });
    expect(solidity?.level).toBe('poor');
    expect(solidity?.issues[0]).toMatchObject({ code: 'few_criteria', severity: 'major' });
    expect(solidity?.issues[0].message).toContain('3 critères pondérés');
  });

  it('trop pauvre : aucun critère pondéré (ancien barème à plat)', () => {
    const flat = five.map((point) => ({ ...point, requirementTier: undefined, importanceWeight: undefined }));
    expect(codes({ keyPoints: flat, expectedExpertiseLevel: level })).toEqual(['no_rubric', 'no_gate']);
    expect(assessRubricSolidity({ jobAnalysis: { keyPoints: flat } })?.level).toBe('poor');
  });

  it('trop pauvre : fiche très courte ; sans texte fourni, la longueur n’est pas jugée', () => {
    const jobAnalysis = { keyPoints: [gate, ...five], expectedExpertiseLevel: level };
    expect(codes(jobAnalysis, 'Cherche dev Java senior, Paris, ASAP.')).toEqual(['short_posting']);
    expect(codes(jobAnalysis, '')).toEqual([]);
    expect(codes(jobAnalysis)).toEqual([]);
  });

  it('un critère qui pèse 40 % ou plus est signalé avec sa part', () => {
    const heavy = [
      kp('java', { importanceWeight: 0.4 }),
      ...['b', 'c', 'd', 'e'].map((id) => kp(id, { importanceWeight: 0.15 })),
    ];
    const solidity = assessRubricSolidity({
      jobAnalysis: { keyPoints: [gate, ...heavy], expectedExpertiseLevel: level },
    });
    expect(solidity?.issues).toHaveLength(1);
    expect(solidity?.issues[0].message).toBe('« java » pèse 40 % du score à lui seul.');
  });

  it('la part se lit sur les poids ramenés à 100, pas sur les poids bruts', () => {
    const raw = [
      kp('java', { importanceWeight: 0.3 }),
      ...['b', 'c', 'd', 'e'].map((id) => kp(id, { importanceWeight: 0.1 })),
    ];
    // 0,3 sur un total de 0,7 : 43 % du score.
    expect(codes({ keyPoints: [gate, ...raw], expectedExpertiseLevel: level })).toEqual(['concentrated']);
  });

  it('30 % du score sur du savoir-être ou du transférable : signalé', () => {
    const soft = [
      kp('a'),
      kp('b'),
      kp('c'),
      kp('ecoute', { aspect: 'soft_skills' }),
      kp('secteur', { evidenceTypeExpected: 'transferable_proven' }),
    ];
    const solidity = assessRubricSolidity({
      jobAnalysis: { keyPoints: [gate, ...soft], expectedExpertiseLevel: level },
    });
    expect(solidity?.issues.map((issue) => issue.code)).toEqual(['hard_to_prove']);
    expect(solidity?.issues[0].message).toContain('40 % du score');
  });
});

describe('questions au client', () => {
  it('les questions des constats d’abord, puis celles de l’analyse, sans doublon', () => {
    const jobAnalysis: Partial<JobPostingAnalysis> = {
      keyPoints: five,
      openQuestions: [' Quel budget ? ', 'Quel budget ?', '', 'Télétravail possible ?'],
    };
    const questions = clientQuestions(jobAnalysis, assessRubricSolidity({ jobAnalysis }));
    expect(questions).toHaveLength(4);
    expect(questions[0]).toContain('non négociables');
    expect(questions[1]).toContain('Quel niveau');
    expect(questions.slice(2)).toEqual(['Quel budget ?', 'Télétravail possible ?']);
  });

  it('les questions de calibrage du niveau n’y sont pas', () => {
    const jobAnalysis = {
      keyPoints: [gate, ...five],
      expectedExpertiseLevel: {
        ...level,
        recruiterCalibrationQuestions: ['Avez-vous déjà conçu une architecture ?'],
      } as JobPostingAnalysis['expectedExpertiseLevel'],
      openQuestions: ['Quel budget ?'],
    };
    expect(clientQuestions(jobAnalysis, assessRubricSolidity({ jobAnalysis }))).toEqual(['Quel budget ?']);
  });

  it('le message numérote les questions et nomme la mission', () => {
    const message = buildClientQuestionsMessage({
      mission: { title: 'Développeur back-end', company: 'Acme' },
      questions: ['Quel budget ?', 'Télétravail possible ?'],
    });
    expect(message).toBe(
      [
        'Bonjour,',
        '',
        'Pour vous présenter des profils au plus juste sur la mission « Développeur back-end », j’ai besoin de quelques précisions :',
        '',
        '1. Quel budget ?',
        '2. Télétravail possible ?',
        '',
        'Merci d’avance pour votre retour.',
      ].join('\n'),
    );
  });

  it('une seule question : pas de numéro ; aucune question : pas de message', () => {
    const one = buildClientQuestionsMessage({ mission: {}, questions: ['Quel budget ?'] });
    expect(one).toContain('sur votre mission, j’ai besoin d’une précision');
    expect(one).toContain('\nQuel budget ?\n');
    expect(buildClientQuestionsMessage({ mission: { title: 'X' }, questions: [] })).toBeNull();
  });
});
