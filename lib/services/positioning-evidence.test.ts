import { describe, expect, it } from 'vitest';
import type { ExtractedCV, PositioningSkillMatch } from '@/lib/schema';
import {
  annotateSkillMatchesEvidence,
  buildEvidenceCorpus,
  tokenizeEvidenceText,
  verifyEvidenceQuote,
} from '@/lib/services/positioning-evidence';

const REF = new Date('2026-12-08T00:00:00Z');

const CV: ExtractedCV = {
  language: 'fr',
  personalInfo: { firstName: 'Nadia', lastName: 'Benkacem', title: 'Développeuse back-end senior', location: 'Villeurbanne (69)' },
  summary: 'Développeuse **Java** depuis 8 ans, à l’aise avec Kafka.',
  experiences: [
    {
      role: 'Développeuse senior, référente technique',
      company: 'Assurances Mérival',
      startDate: '03/2021',
      isCurrent: true,
      description: [
        'Conception et développement de 14 microservices Java 17 / Spring Boot 3 pour la plateforme de souscription.',
        'Mise en place d’un bus d’événements Kafka (12 topics, 40 millions de messages par jour).',
      ],
      skills: ['Java', 'Kafka'],
    },
    {
      role: 'Développeuse back-end',
      company: 'Néoflux',
      startDate: '09/2018',
      endDate: '02/2021',
      isCurrent: false,
      description: ['API REST Java 11 / Spring Boot 2 de suivi de colis.'],
    },
  ],
  education: [{ degree: 'Master informatique', school: 'Université Grenoble Alpes', year: '2015' }],
  skills: {
    technologies: [
      { name: 'PostgreSQL', source: 'extracted', starred: true, added: true },
      { name: 'Gatling', source: 'inferred', starred: false, added: false },
      { name: 'JavaScript', source: 'extracted', starred: false, added: true },
    ],
    softSkills: [],
    expertises: [],
    methodologies: [],
  },
};

const corpus = buildEvidenceCorpus(CV, {
  referenceDate: REF,
  recruiterTexts: ['Elle anime un point hebdomadaire en anglais avec Dublin depuis 2023.'],
});

describe('tokenizeEvidenceText', () => {
  it('ignore la casse, les accents, la ponctuation et le gras', () => {
    expect(tokenizeEvidenceText('  **Événements** Kafka, (12 topics).')).toEqual(['evenements', 'kafka', '12', 'topics']);
  });

  it('garde les noms de technologies à signes', () => {
    expect(tokenizeEvidenceText('C++, C# et Node.js.')).toEqual(['c++', 'c#', 'et', 'node.js']);
  });
});

describe('verifyEvidenceQuote', () => {
  it('retrouve une citation exacte dans une expérience, avec sa durée', () => {
    const check = verifyEvidenceQuote('Mise en place d’un bus d’événements Kafka', corpus);
    expect(check).toMatchObject({ status: 'verified', kind: 'practised', origin: 'Assurances Mérival, Développeuse senior, référente technique' });
    // mars 2021 → décembre 2026, bornes incluses
    expect(check.months).toBe(70);
  });

  it('accepte une citation coupée par des points de suspension', () => {
    const check = verifyEvidenceQuote('« Conception et développement de 14 microservices … plateforme de souscription »', corpus);
    expect(check.status).toBe('verified');
  });

  it('accepte une citation à cheval sur deux lignes de la même expérience', () => {
    const check = verifyEvidenceQuote('plateforme de souscription. Mise en place d’un bus', corpus);
    expect(check).toMatchObject({ status: 'verified', kind: 'practised' });
  });

  it('préfère l’expérience à la simple mention quand le mot est aux deux endroits', () => {
    expect(verifyEvidenceQuote('Kafka', corpus)).toMatchObject({ status: 'verified', kind: 'practised' });
  });

  it('rend la ligne entière quand la citation n’est qu’un mot trouvé dans une ligne', () => {
    const noTags = buildEvidenceCorpus(
      { ...CV, experiences: CV.experiences.map((exp) => ({ ...exp, skills: undefined })) },
      { referenceDate: REF },
    );
    expect(verifyEvidenceQuote('Kafka', noTags).quote).toBe(
      'Mise en place d’un bus d’événements Kafka (12 topics, 40 millions de messages par jour).',
    );
    // Dans une liste de compétences, le mot reste le mot.
    expect(verifyEvidenceQuote('PostgreSQL', noTags).quote).toBe('PostgreSQL');
  });

  it('ne confond pas « Java » et « JavaScript »', () => {
    const onlyJs = buildEvidenceCorpus({ ...CV, experiences: [], summary: '' }, { referenceDate: REF });
    expect(verifyEvidenceQuote('Java', onlyJs).status).toBe('rejected');
    expect(verifyEvidenceQuote('JavaScript', onlyJs)).toMatchObject({ status: 'verified', kind: 'mentioned', origin: 'Liste de compétences' });
  });

  it('classe la formation à part', () => {
    expect(verifyEvidenceQuote('Master informatique', corpus)).toMatchObject({ status: 'verified', kind: 'training' });
  });

  it('refuse une compétence que l’extraction a seulement déduite', () => {
    expect(verifyEvidenceQuote('Gatling', corpus).status).toBe('rejected');
  });

  it('accepte une réponse du recruteur comme preuve', () => {
    expect(verifyEvidenceQuote('point hebdomadaire en anglais avec Dublin', corpus)).toMatchObject({
      status: 'verified',
      kind: 'recruiter',
      origin: 'Réponse du recruteur',
    });
  });

  it('remplace une citation approximative par le passage réel', () => {
    const check = verifyEvidenceQuote('Mise en place du bus d’événements Kafka avec 12 topics et 40 millions de messages', corpus);
    expect(check.status).toBe('repaired');
    expect(check.quote).toBe('Mise en place d’un bus d’événements Kafka (12 topics, 40 millions de messages par jour).');
  });

  it('rejette une citation inventée', () => {
    expect(verifyEvidenceQuote('Pilotage d’une équipe de 12 développeurs en Inde', corpus).status).toBe('rejected');
  });

  it('ne vérifie que les valeurs d’une citation recopiée avec la syntaxe JSON', () => {
    expect(verifyEvidenceQuote('"skills": ["Java", "Kafka"]', corpus)).toMatchObject({
      status: 'verified',
      kind: 'practised',
      quote: 'Java, Kafka',
    });
    // Une valeur absente du CV est écartée ; la preuve vaut sa valeur la plus faible.
    expect(verifyEvidenceQuote('"skills": ["Kafka", "PostgreSQL", "Terraform"]', corpus)).toMatchObject({
      status: 'verified',
      kind: 'mentioned',
      quote: 'Kafka, PostgreSQL',
    });
    expect(verifyEvidenceQuote('"name": "Terraform"', corpus).status).toBe('rejected');
  });

  it('retrouve une citation faite de l’en-tête d’une expérience', () => {
    expect(verifyEvidenceQuote('Développeuse back-end @ Néoflux', corpus)).toMatchObject({
      status: 'verified',
      kind: 'practised',
      months: 30,
    });
  });

  it('traite NO_EVIDENCE, le vide et l’absence comme « pas de citation »', () => {
    for (const quote of ['NO_EVIDENCE', 'no evidence', '   ', '', undefined, null]) {
      expect(verifyEvidenceQuote(quote, corpus).status).toBe('none');
    }
  });
});

describe('annotateSkillMatchesEvidence', () => {
  const match = (over: Partial<PositioningSkillMatch>): PositioningSkillMatch => ({
    skill: 'Kafka',
    category: 'Backend',
    relevance: 'strong',
    comment: '',
    note: '',
    ...over,
  });

  it('annote une citation retrouvée et retire une citation introuvable', () => {
    const [ok, invented, none] = annotateSkillMatchesEvidence(
      [
        match({ evidenceQuote: 'bus d’événements Kafka' }),
        match({ skill: 'Management', evidenceQuote: 'Pilotage d’une équipe de 12 développeurs en Inde' }),
        match({ skill: 'Gatling', relevance: 'missing', evidenceQuote: 'NO_EVIDENCE' }),
      ],
      corpus,
    );
    expect(ok).toMatchObject({ evidenceStatus: 'verified', evidenceKind: 'practised', evidenceMonths: 70 });
    expect(invented).toMatchObject({ evidenceStatus: 'rejected', evidenceQuote: 'NO_EVIDENCE' });
    expect(invented.evidenceKind).toBeUndefined();
    expect(none).toMatchObject({ evidenceStatus: 'none', evidenceQuote: 'NO_EVIDENCE' });
  });

  it('rattache une technologie citée dans le résumé à l’expérience qui la nomme', () => {
    const keyPoints = [
      { id: 'kafka', label: 'Kafka', aspect: 'technical', canonicalSkillKey: 'kafka' },
      { id: 'spring', label: 'Spring Boot', aspect: 'technical', canonicalSkillKey: 'spring-boot' },
      { id: 'postgres', label: 'PostgreSQL', aspect: 'technical', canonicalSkillKey: 'postgresql' },
      { id: 'aise', label: 'À l’aise', aspect: 'soft_skills', canonicalSkillKey: undefined },
    ] as unknown as Parameters<typeof annotateSkillMatchesEvidence>[2];
    const [kafka, spring, postgres, soft] = annotateSkillMatchesEvidence(
      [
        match({ keyPointId: 'kafka', evidenceQuote: 'à l’aise avec Kafka' }),
        match({ keyPointId: 'spring', skill: 'Spring Boot', evidenceQuote: 'Développeuse Java depuis 8 ans' }),
        match({ keyPointId: 'postgres', skill: 'PostgreSQL', evidenceQuote: 'PostgreSQL' }),
        match({ keyPointId: 'aise', skill: 'Aisance', evidenceQuote: 'à l’aise avec Kafka' }),
      ],
      corpus,
      keyPoints,
    );
    expect(kafka).toMatchObject({
      evidenceStatus: 'repaired',
      evidenceKind: 'practised',
      evidenceQuote: 'Mise en place d’un bus d’événements Kafka (12 topics, 40 millions de messages par jour).',
    });
    // « spring-boot » retrouve « Spring Boot 3 » ; l'expérience la plus longue l'emporte.
    expect(spring).toMatchObject({ evidenceKind: 'practised', evidenceMonths: 70 });
    // Nommée nulle part dans une expérience : reste une mention.
    expect(postgres).toMatchObject({ evidenceStatus: 'verified', evidenceKind: 'mentioned' });
    // Critère non technique : pas de rattachement.
    expect(soft).toMatchObject({ evidenceStatus: 'verified', evidenceKind: 'mentioned' });
  });

  it('prend l’expérience pour preuve quand la citation est introuvable ou absente (D-20)', () => {
    const keyPoints = [
      { id: 'kafka', label: 'Kafka', aspect: 'technical', canonicalSkillKey: 'kafka' },
      { id: 'lead', label: 'Encadrement', aspect: 'soft_skills', canonicalSkillKey: undefined },
    ] as unknown as Parameters<typeof annotateSkillMatchesEvidence>[2];
    const [invented, silent, missing, soft] = annotateSkillMatchesEvidence(
      [
        match({ keyPointId: 'kafka', evidenceQuote: 'Pilotage d’un cluster Kafka de 300 brokers chez un opérateur' }),
        match({ keyPointId: 'kafka', evidenceQuote: 'NO_EVIDENCE' }),
        match({ keyPointId: 'kafka', relevance: 'missing', evidenceQuote: 'NO_EVIDENCE' }),
        match({ keyPointId: 'lead', skill: 'Encadrement', evidenceQuote: 'Pilotage d’une équipe de 12 développeurs en Inde' }),
      ],
      corpus,
      keyPoints,
    );
    const line = 'Mise en place d’un bus d’événements Kafka (12 topics, 40 millions de messages par jour).';
    expect(invented).toMatchObject({ evidenceStatus: 'repaired', evidenceKind: 'practised', evidenceQuote: line });
    expect(silent).toMatchObject({ evidenceStatus: 'repaired', evidenceKind: 'practised', evidenceQuote: line });
    // Le modèle juge le critère absent : le code ne lui cherche pas de preuve.
    expect(missing).toMatchObject({ evidenceStatus: 'none', evidenceQuote: 'NO_EVIDENCE' });
    // Critère non technique : une citation inventée reste rejetée.
    expect(soft).toMatchObject({ evidenceStatus: 'rejected', evidenceQuote: 'NO_EVIDENCE' });
  });

  it('efface les annotations d’un passage précédent', () => {
    const [again] = annotateSkillMatchesEvidence(
      [match({ evidenceQuote: 'rien de tel dans ce CV, vraiment rien', evidenceStatus: 'verified', evidenceKind: 'practised', evidenceMonths: 12 })],
      corpus,
    );
    expect(again.evidenceStatus).toBe('rejected');
    expect(again.evidenceKind).toBeUndefined();
    expect(again.evidenceMonths).toBeUndefined();
  });
});
