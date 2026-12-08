import { describe, expect, it } from 'vitest';
import {
  cvFileNameOf,
  evidenceKindLabel,
  evidenceLineLabel,
  evidenceOf,
  formatEvidenceDuration,
} from './skill-point';

describe('evidenceOf', () => {
  it('rend la citation sans ses guillemets', () => {
    expect(evidenceOf('« Migration du moteur vers Spring Boot 3 »')).toBe('Migration du moteur vers Spring Boot 3');
    expect(evidenceOf('"Bus Kafka (2019)"')).toBe('Bus Kafka (2019)');
    expect(evidenceOf('  six ans de Java  ')).toBe('six ans de Java');
  });

  it('ne montre jamais le jeton d’absence de preuve', () => {
    expect(evidenceOf('NO_EVIDENCE')).toBeNull();
    expect(evidenceOf('no evidence')).toBeNull();
    expect(evidenceOf('')).toBeNull();
    expect(evidenceOf(undefined)).toBeNull();
  });
});

describe('cvFileNameOf', () => {
  it('garde le nom du fichier, sans le préfixe numérique du stockage', () => {
    expect(cvFileNameOf('https://x.supabase.co/storage/v1/cvs/1733300000_CV_Camille_Durand.pdf?token=abc')).toBe(
      'CV_Camille_Durand.pdf',
    );
    expect(cvFileNameOf('CV.docx')).toBe('CV.docx');
    expect(cvFileNameOf(null)).toBeNull();
  });
});

describe('état et nature de la preuve (phase 15)', () => {
  it('formate une durée en années et mois', () => {
    expect(formatEvidenceDuration(70)).toBe('5 ans 10 mois');
    expect(formatEvidenceDuration(24)).toBe('2 ans');
    expect(formatEvidenceDuration(12)).toBe('1 an');
    expect(formatEvidenceDuration(8)).toBe('8 mois');
    expect(formatEvidenceDuration(0)).toBeNull();
    expect(formatEvidenceDuration(undefined)).toBeNull();
  });

  it('dit ce que vaut la preuve', () => {
    expect(evidenceKindLabel('practised', 70)).toBe('Pratiqué, 5 ans 10 mois');
    expect(evidenceKindLabel('practised')).toBe('Pratiqué');
    expect(evidenceKindLabel('mentioned')).toBe('Mentionné, sans expérience qui le montre');
    expect(evidenceKindLabel('training')).toBe('Formation');
    expect(evidenceKindLabel('recruiter')).toBe('Confirmé par le recruteur');
    expect(evidenceKindLabel(undefined)).toBeNull();
  });

  it('nomme la ligne de citation selon son état', () => {
    expect(evidenceLineLabel('verified', true)).toBe('Citation du CV');
    expect(evidenceLineLabel(undefined, true)).toBe('Citation du CV');
    expect(evidenceLineLabel('repaired', true)).toBe('Citation du CV, rétablie');
    expect(evidenceLineLabel('rejected', false)).toBe('Citation introuvable dans le CV');
    expect(evidenceLineLabel('none', false)).toBe('Aucune citation dans le CV');
    expect(evidenceLineLabel(undefined, false)).toBe('Aucune citation dans le CV');
  });
});
