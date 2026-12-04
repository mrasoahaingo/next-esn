import { describe, expect, it } from 'vitest';
import {
  cvStatus,
  cvTrack,
  isCvWorkflowRunning,
  isPositioningWorkflowRunning,
  positioningResetStatus,
  positioningStatus,
} from './cv-status';

describe('cvStatus', () => {
  it('donne un libellé français et un ton à chaque statut connu', () => {
    expect(cvStatus('extracting')).toEqual({ label: 'En extraction', tone: 'info', pulse: true });
    expect(cvStatus('reviewing').tone).toBe('warn');
    expect(cvStatus('ready').tone).toBe('ok');
    expect(cvStatus('error')).toEqual({ label: 'Échec', tone: 'err', pulse: false });
  });

  it('traite un statut inconnu comme « Importé »', () => {
    expect(cvStatus('mystère')).toEqual(cvStatus('uploaded'));
  });
});

describe('positioningStatus', () => {
  it('fait respirer la pastille pendant l’analyse et la génération', () => {
    expect(positioningStatus('analyzing').pulse).toBe(true);
    expect(positioningStatus('generating').pulse).toBe(true);
    expect(positioningStatus('analyzed').pulse).toBe(false);
  });

  it('traite un statut inconnu comme « Brouillon »', () => {
    expect(positioningStatus('')).toEqual(positioningStatus('draft'));
  });
});

describe('workflows annulables', () => {
  it('ne propose l’annulation que pendant un travail en cours', () => {
    expect(isCvWorkflowRunning('extracting')).toBe(true);
    expect(isCvWorkflowRunning('reviewing')).toBe(false);
    expect(isPositioningWorkflowRunning('analyzing')).toBe(true);
    expect(isPositioningWorkflowRunning('generating')).toBe(true);
    expect(isPositioningWorkflowRunning('analyzed')).toBe(false);
  });

  it('ramène un positionnement au statut d’avant le travail annulé', () => {
    expect(positioningResetStatus('analyzing')).toBe('draft');
    expect(positioningResetStatus('generating')).toBe('analyzed');
  });
});

describe('cvTrack', () => {
  it('nomme les trois étapes et marque celle en cours', () => {
    expect(cvTrack('extracting').steps.map((s) => s.state)).toEqual(['now', 'todo', 'todo']);
    expect(cvTrack('reviewing').steps.map((s) => s.state)).toEqual(['done', 'now', 'todo']);
    expect(cvTrack('ready').steps.map((s) => s.state)).toEqual(['done', 'done', 'done']);
    expect(cvTrack('reviewing').steps.map((s) => s.label)).toEqual(['Extraction', 'Relecture', 'Prêt']);
  });

  it('met l’extraction en échec et garde le ton du statut', () => {
    expect(cvTrack('error').steps[0].state).toBe('failed');
    expect(cvTrack('error').tone).toBe(cvStatus('error').tone);
    expect(cvTrack('extracting').tone).toBe(cvStatus('extracting').tone);
  });

  it('dit ce qu’il reste à faire quand quelqu’un doit agir', () => {
    expect(cvTrack('uploaded').hint).toBe('Extraction à lancer');
    expect(cvTrack('reviewing').hint).toBe('Fiche à relire');
    expect(cvTrack('ready').hint).toBeUndefined();
  });

  it('traite un statut inconnu comme « Importé »', () => {
    expect(cvTrack('mystère')).toEqual(cvTrack('uploaded'));
  });
});
