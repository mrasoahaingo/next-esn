import { beforeEach, describe, expect, it } from 'vitest';
import { useCvTextOriginalsStore } from './cv-text-originals.store';

const store = () => useCvTextOriginalsStore.getState();

describe('useCvTextOriginalsStore', () => {
  beforeEach(() => store().reset());

  it('garde le premier original malgré plusieurs reformulations', () => {
    store().remember('summary', 'Texte extrait');
    store().remember('summary', 'Première reformulation');
    expect(store().originals.summary).toBe('Texte extrait');
  });

  it('oublie un champ', () => {
    store().remember('personalInfo.title', 'Dev');
    store().forget('personalInfo.title');
    expect(store().originals).toEqual({});
  });

  it('oublie une section entière sans toucher aux autres', () => {
    store().remember('experiences.0.role', 'a');
    store().remember('experiences.1.description.2', 'b');
    store().remember('experiencesX', 'c');
    store().remember('education.0.degree', 'd');
    store().forgetPrefix('experiences');
    expect(store().originals).toEqual({ experiencesX: 'c', 'education.0.degree': 'd' });
  });

  it('se vide au changement de CV', () => {
    store().remember('summary', 'x');
    store().reset();
    expect(store().originals).toEqual({});
  });
});
