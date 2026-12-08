import { describe, expect, it } from 'vitest';
import type { ExtractedCV, JobPostingAnalysis, PositioningAnalysis } from '@/lib/schema';
import {
  buildAnalysisUserContent,
  buildComputedScoreSynthesisBlock,
  buildGenerateUserContent,
  buildPositioningSynthesisUserContent,
  buildSkillMatchesRubricRulesBlock,
} from '@/lib/services/positioning.service';

const REF = new Date('2026-11-15T00:00:00Z');

function baseCv(overrides: Partial<ExtractedCV> = {}): ExtractedCV {
  return {
    language: 'fr',
    personalInfo: {
      firstName: 'Jean',
      lastName: 'Dupont',
      title: 'Développeur',
    },
    summary: 'Résumé.',
    experiences: [],
    education: [],
    skills: {
      technologies: [],
      softSkills: [],
      expertises: [],
      methodologies: [],
    },
    ...overrides,
  };
}

const analysis = {
  skillMatches: [],
  experienceRelevance: [],
  gaps: [],
} as unknown as PositioningAnalysis;

function generate(cv: ExtractedCV): string {
  return buildGenerateUserContent(cv, 'Fiche de poste', analysis, {}, null, null, { referenceDate: REF });
}

describe('buildGenerateUserContent — règles de sortie', () => {
  it('ajoute le bloc « Règles de sortie » (pas de "null", pas de markdown dans les compétences)', () => {
    const content = generate(baseCv());
    expect(content).toContain('## Règles de sortie');
    expect(content).toContain('"null"');
    expect(content).toMatch(/compétences[^\n]*markdown/i);
  });

  it('n’injecte pas un champ "null" du CV source dans le prompt', () => {
    const cv = baseCv({
      personalInfo: {
        firstName: 'Jean',
        lastName: 'Dupont',
        title: 'Développeur',
        phone: 'null',
      },
    });
    expect(generate(cv)).not.toContain('"phone"');
  });
});

describe('buildGenerateUserContent — années d’expérience', () => {
  it('impose la durée calculée dans le CV injecté et dans les règles de sortie', () => {
    const cv = baseCv({
      personalInfo: { firstName: 'Jean', lastName: 'Dupont', title: 'Dev', yearsOfExperience: '10 ans' },
      experiences: [{ role: 'Dev', company: 'Acme', startDate: '09/2019', isCurrent: true, description: [] }],
    });
    const content = generate(cv);
    expect(content).toContain('"yearsOfExperience": "7 ans"');
    expect(content).not.toContain('10 ans');
    const rules = content.slice(content.indexOf('## Règles de sortie'));
    expect(rules).toContain('**7 ans**');
    expect(rules).toContain('"7 ans"');
  });
});

describe('règles du barème et score calculé (phase 15)', () => {
  const jobAnalysis = {
    executiveSummary: 'Lead Java en assurance.',
    keyPoints: [
      { id: 'java-17', label: 'Java 17', aspect: 'technical', category: 'Technique', importanceRank: 1, roleInMission: '' },
      { id: 'sur-site-lyon', label: 'Sur site à Lyon', aspect: 'constraints', category: 'Contraintes', importanceRank: 2, roleInMission: '' },
    ],
  } as unknown as JobPostingAnalysis;

  it('impose une entrée par point clé quand la mission a un barème', () => {
    const block = buildSkillMatchesRubricRulesBlock(jobAnalysis);
    expect(block).toContain('une entrée par point clé du barème, sans en omettre aucun');
    expect(block).toContain('NO_EVIDENCE');
    expect(block).toContain('Identifiants attendus dans `keyPointId` : java-17, sur-site-lyon');
    const content = buildAnalysisUserContent(baseCv(), 'Fiche brute', jobAnalysis, null, { referenceDate: REF }, null);
    expect(content.endsWith(block)).toBe(true);
  });

  it('demande une entrée pour le niveau d’expertise attendu', () => {
    const withLevel = {
      ...jobAnalysis,
      expectedExpertiseLevel: { summary: '', statedLevel: 'Lead Java', interpretedBand: 'expert_lead', signalsFromPosting: [], hardOnLevel: true, recruiterCalibrationQuestions: [] },
    } as unknown as JobPostingAnalysis;
    const block = buildSkillMatchesRubricRulesBlock(withLevel);
    expect(block).toContain('`keyPointId` = `expertise-level`, `skill` = « Niveau attendu : expert ou lead »');
    expect(block).toContain('Identifiants attendus dans `keyPointId` : expertise-level, java-17, sur-site-lyon');
    expect(buildSkillMatchesRubricRulesBlock(jobAnalysis)).not.toContain('expertise-level');
  });

  it('dit à la synthèse quand le niveau plafonne le score', () => {
    const block = buildComputedScoreSynthesisBlock({ rubric: { method: 'rubric', score: 39, scoreBeforeCap: 84, criteria: [] } });
    expect(block).toContain('Le barème donne 84 points');
    expect(block).toContain('le score est plafonné à 39');
  });

  it('n’ajoute rien sans barème', () => {
    expect(buildSkillMatchesRubricRulesBlock(null)).toBe('');
    expect(buildSkillMatchesRubricRulesBlock({ executiveSummary: '', keyPoints: [] } as unknown as JobPostingAnalysis)).toBe('');
    const content = buildAnalysisUserContent(baseCv(), 'Fiche brute', null, null, { referenceDate: REF }, null);
    expect(content).not.toContain('Règles de sortie pour skillMatches');
  });

  it('transmet le score calculé à la synthèse, et seulement celui-là', () => {
    const computed = buildComputedScoreSynthesisBlock({ rubric: { method: 'rubric', score: 74, criteria: [] } });
    expect(computed).toContain('Le score affiché à l\'utilisateur est **74 / 100**');
    // Le modèle garde sa propre estimation : c'est elle que le contrôle d'écart compare au calcul.
    expect(computed).toContain('donne ta propre estimation, indépendante du calcul');
    expect(computed).not.toContain('vaut exactement');
    expect(buildComputedScoreSynthesisBlock({ rubric: { method: 'model', reason: 'no_rubric', criteria: [] } })).toBe('');
    expect(buildComputedScoreSynthesisBlock({})).toBe('');
    const synthesis = buildPositioningSynthesisUserContent(
      baseCv(),
      'Fiche brute',
      { rubric: { method: 'rubric', score: 74, criteria: [] } },
      jobAnalysis,
      null,
      { referenceDate: REF },
      null,
    );
    expect(synthesis).toContain('## Score affiché : calculé par le système');
  });
});
