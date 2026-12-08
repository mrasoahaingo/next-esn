import { beforeEach, describe, expect, it } from 'vitest';
import { useCvTextOriginalsStore } from './cv-text-originals.store';

const store = () => useCvTextOriginalsStore.getState();

describe('useCvTextOriginalsStore', () => {
  beforeEach(() => store().reset());

  it('garde l’original malgré plusieurs reformulations', () => {
    store().applyRewrite('summary', { before: 'Texte extrait', result: 'IA 1', mode: 'correct' });
    store().applyRewrite('summary', { before: 'IA 1', result: 'IA 2', mode: 'rephrase' });
    expect(store().entries.summary).toEqual({ original: 'Texte extrait', ai: 'IA 2', side: 'ai', mode: 'rephrase' });
  });

  it('bascule sans perdre les retouches de chaque côté', () => {
    store().applyRewrite('t', { before: 'orig', result: 'ia', mode: 'correct' });
    // Retouche de la version IA, puis retour à l'original : la retouche est rangée côté IA.
    expect(store().switchSide('t', 'original', 'ia retouchée')).toBe('orig');
    expect(store().entries.t.ai).toBe('ia retouchée');
    // Retouche de l'original, puis retour à l'IA : la retouche est rangée côté original.
    expect(store().switchSide('t', 'ai', 'orig retouché')).toBe('ia retouchée');
    expect(store().entries.t).toMatchObject({ original: 'orig retouché', side: 'ai' });
  });

  it('ne fait rien en restant du même côté ou sans version', () => {
    expect(store().switchSide('absent', 'original', 'x')).toBeNull();
    store().applyRewrite('t', { before: 'a', result: 'b', mode: 'correct' });
    expect(store().switchSide('t', 'ai', 'b')).toBeNull();
  });

  it('une nouvelle demande depuis l’original repart de ce texte', () => {
    store().applyRewrite('t', { before: 'a', result: 'b', mode: 'correct' });
    store().switchSide('t', 'original', 'b');
    store().applyRewrite('t', { before: 'a modifié', result: 'c', mode: 'rephrase' });
    expect(store().entries.t).toEqual({ original: 'a modifié', ai: 'c', side: 'ai', mode: 'rephrase' });
  });

  it('oublie une section entière sans toucher aux autres', () => {
    for (const key of ['experiences.0.role', 'experiences.1.description.2', 'experiencesX', 'education.0.degree']) {
      store().applyRewrite(key, { before: 'o', result: 'i', mode: 'correct' });
    }
    store().forgetPrefix('experiences');
    expect(Object.keys(store().entries).sort()).toEqual(['education.0.degree', 'experiencesX']);
  });

  it('se vide au changement de CV', () => {
    store().applyRewrite('summary', { before: 'o', result: 'i', mode: 'correct' });
    store().reset();
    expect(store().entries).toEqual({});
  });
});
