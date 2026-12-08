import { describe, expect, it } from 'vitest';
import type { ExtractedCV } from '@/lib/schema';
import {
  comparableText,
  enforceTailoredCvIntegrity,
  summarizeTailoredCvIntegrity,
} from '@/lib/services/tailored-cv-integrity';

const SOURCE: ExtractedCV = {
  language: 'fr',
  personalInfo: { firstName: 'Nadia', lastName: 'Benkacem', title: 'Développeuse back-end', yearsOfExperience: '8 ans' },
  summary: 'Développeuse **Java** depuis 8 ans.',
  experiences: [
    {
      role: 'Référente technique',
      company: 'Assurances Mérival',
      startDate: '03/2021',
      isCurrent: true,
      description: ['Référente technique d’une équipe de 3 développeurs.', 'Bus d’événements Kafka.'],
      skills: ['Java', 'Kafka'],
    },
    {
      role: 'Développeuse back-end',
      company: 'Néoflux',
      startDate: '09/2018',
      endDate: '02/2021',
      isCurrent: false,
      description: ['API REST Java 11.'],
    },
  ],
  education: [{ degree: 'Master informatique', school: 'UGA', year: '2015' }],
  skills: {
    technologies: [
      { name: 'Java', source: 'extracted', starred: true, added: true },
      { name: 'PostgreSQL', source: 'extracted', starred: false, added: false },
    ],
    softSkills: [],
    expertises: [],
    methodologies: [],
  },
  strengths: ['Autonome'],
};

const clone = (cv: ExtractedCV): ExtractedCV => JSON.parse(JSON.stringify(cv)) as ExtractedCV;

describe('comparableText', () => {
  it('ignore le gras et les espaces', () => {
    expect(comparableText('  Bus **d’événements**   Kafka. ')).toBe('Bus d’événements Kafka.');
    expect(comparableText(undefined)).toBe('');
  });
});

describe('enforceTailoredCvIntegrity', () => {
  it('garde le gras quand le texte est celui du CV d’origine', () => {
    const tailored = clone(SOURCE);
    tailored.summary = '**Développeuse Java** depuis 8 ans.';
    tailored.experiences[0].description[1] = 'Bus d’événements **Kafka**.';
    tailored.personalInfo.yearsOfExperience = '8 ans';
    const { cv, restored } = enforceTailoredCvIntegrity(SOURCE, tailored);
    expect(restored).toEqual([]);
    expect(cv.summary).toBe('**Développeuse Java** depuis 8 ans.');
    expect(cv.experiences[0].description[1]).toBe('Bus d’événements **Kafka**.');
  });

  it('remet le texte d’origine là où le modèle a réécrit', () => {
    const tailored = clone(SOURCE);
    tailored.experiences[0].role = 'Lead développeuse';
    tailored.experiences[0].description[0] = 'Lead technique d’une équipe de **5 développeurs**.';
    tailored.personalInfo.title = 'Lead développeuse back-end Java';
    const { cv, restored } = enforceTailoredCvIntegrity(SOURCE, tailored);
    expect(restored.map((d) => d.label)).toEqual(['Titre', 'Expérience 1, intitulé', 'Expérience 1, mission 1']);
    expect(cv.experiences[0].role).toBe('Référente technique');
    expect(cv.experiences[0].description[0]).toBe('Référente technique d’une équipe de 3 développeurs.');
    expect(cv.personalInfo.title).toBe('Développeuse back-end');
  });

  it('remet la liste d’origine quand une expérience ou une mission a été ajoutée ou retirée', () => {
    const tailored = clone(SOURCE);
    tailored.experiences[0].description.push('Tests de charge Gatling.');
    tailored.experiences[1].skills = ['Java'];
    tailored.education = [];
    const { cv, restored } = enforceTailoredCvIntegrity(SOURCE, tailored);
    expect(restored.map((d) => d.path)).toEqual(['experiences[0].description', 'experiences[1].skills', 'education']);
    expect(cv.experiences[0].description).toEqual(SOURCE.experiences[0].description);
    expect(cv.experiences[1].skills).toBeUndefined();
    expect(cv.education).toEqual(SOURCE.education);

    const dropped = clone(SOURCE);
    dropped.experiences.pop();
    expect(enforceTailoredCvIntegrity(SOURCE, dropped).cv.experiences).toHaveLength(2);
  });

  it('remet les compétences d’origine : nom, présence dans le PDF, liste', () => {
    const tailored = clone(SOURCE);
    tailored.skills.technologies[1] = { name: 'PostgreSQL avancé', source: 'extracted', starred: true, added: true };
    tailored.skills.methodologies = [{ name: 'Scrum', source: 'inferred', starred: false, added: true }];
    tailored.strengths = ['Autonome', 'Leader'];
    const { cv, restored } = enforceTailoredCvIntegrity(SOURCE, tailored);
    expect(cv.skills.technologies[1]).toEqual(SOURCE.skills.technologies[1]);
    expect(cv.skills.methodologies).toEqual([]);
    expect(cv.strengths).toEqual(['Autonome']);
    expect(restored.map((d) => d.path)).toEqual([
      'skills.technologies[1].name',
      'skills.technologies[1].flags',
      'skills.methodologies',
      'strengths',
    ]);
  });

  it('ne compare pas les années d’expérience, valeur calculée', () => {
    const tailored = clone(SOURCE);
    tailored.personalInfo.yearsOfExperience = '9 ans';
    const { cv, restored } = enforceTailoredCvIntegrity(SOURCE, tailored);
    expect(restored).toEqual([]);
    expect(cv.personalInfo.yearsOfExperience).toBe('9 ans');
  });
});

describe('summarizeTailoredCvIntegrity', () => {
  it('compte le gras et les écarts sans rien modifier', () => {
    const tailored = clone(SOURCE);
    tailored.summary = '**Développeuse Java** depuis **8 ans**.';
    tailored.experiences[0].description[1] = 'Bus d’événements **Kafka** en production.';
    const before = JSON.stringify(tailored);
    const summary = summarizeTailoredCvIntegrity(SOURCE, tailored);
    expect(summary.boldSegments).toBe(3);
    expect(summary.differences).toEqual([{ path: 'experiences[0].description[1]', label: 'Expérience 1, mission 2' }]);
    expect(JSON.stringify(tailored)).toBe(before);
  });

  it('un CV identique n’a aucun écart', () => {
    expect(summarizeTailoredCvIntegrity(SOURCE, clone(SOURCE))).toEqual({ boldSegments: 1, differences: [] });
  });
});
