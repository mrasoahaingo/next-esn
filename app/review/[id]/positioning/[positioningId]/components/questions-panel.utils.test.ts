import { describe, expect, it } from 'vitest';
import {
  countEntriesNotInSnapshot,
  isEntryInSnapshot,
} from './questions-panel.utils';

const e = (id: string, text: string, createdAt: string) => ({ id, text, createdAt });

describe('isEntryInSnapshot', () => {
  const snapshot = { 'candidat:Q1': [e('a', 'Oui, dès janvier.', '2026-12-07T10:00:00Z')] };

  it('reconnaît une note par son id', () => {
    expect(isEntryInSnapshot(snapshot, 'candidat:Q1', e('a', 'texte modifié', 'x'))).toBe(true);
  });

  it('reconnaît une ancienne réponse par son texte (id régénéré)', () => {
    expect(isEntryInSnapshot(snapshot, 'candidat:Q1', e('z', '  Oui, dès janvier. ', 'x'))).toBe(true);
  });

  it('ne confond pas deux questions', () => {
    expect(isEntryInSnapshot(snapshot, 'client:Q1', e('a', 'Oui, dès janvier.', 'x'))).toBe(false);
  });
});

describe('countEntriesNotInSnapshot', () => {
  it('compte les notes ajoutées depuis le dernier calcul', () => {
    const snapshot = { k1: [e('a', 'A', '1')] };
    const entries = { k1: [e('a', 'A', '1'), e('b', 'B', '2')], k2: [e('c', 'C', '3')] };
    expect(countEntriesNotInSnapshot(entries, snapshot)).toBe(2);
    expect(countEntriesNotInSnapshot({}, snapshot)).toBe(0);
  });
});
