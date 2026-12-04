import { describe, expect, it } from 'vitest';
import { cvFileNameOf, evidenceOf } from './skill-point';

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
