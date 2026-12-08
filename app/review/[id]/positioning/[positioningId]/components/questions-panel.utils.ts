import type { PositioningRecruiterAnswerEntry } from '@/lib/services/positioning.service';

type EntriesByKey = Record<string, PositioningRecruiterAnswerEntry[]>;

/**
 * Une note compte-t-elle déjà dans le score ? Elle est dans l'instantané pris au
 * dernier calcul (`analysis_recruiter_answers`) sous la même clé : même id, ou même
 * texte (les anciennes réponses en chaîne reçoivent un id neuf à chaque lecture).
 */
export function isEntryInSnapshot(
  snapshot: EntriesByKey,
  key: string,
  entry: PositioningRecruiterAnswerEntry,
): boolean {
  const list = snapshot[key];
  if (!list?.length) return false;
  const text = entry.text.trim();
  return list.some((s) => s.id === entry.id || s.text.trim() === text);
}

/** Nombre de notes du panneau qui ne sont pas encore dans le score. */
export function countEntriesNotInSnapshot(entries: EntriesByKey, snapshot: EntriesByKey): number {
  let n = 0;
  for (const [key, list] of Object.entries(entries)) {
    for (const entry of list ?? []) {
      if (!isEntryInSnapshot(snapshot, key, entry)) n += 1;
    }
  }
  return n;
}
