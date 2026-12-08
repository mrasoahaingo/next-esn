import { useRef, useCallback, useMemo } from 'react';

const AUTOSAVE_DELAY_MS = 1000;

type AutoSaveState = {
  timer: ReturnType<typeof setTimeout> | null;
  /** Champs à envoyer au prochain PATCH. */
  pending: Record<string, unknown>;
  /** Dernière valeur enregistrée de chaque champ (JSON). */
  persisted: Map<string, string>;
};

function snapshot(value: unknown): string {
  return JSON.stringify(value ?? null);
}

/**
 * Enregistrement différé (PATCH) des champs d'un positionnement.
 *
 * - `prime(data)` : déclare les valeurs chargées depuis la base comme déjà
 *   enregistrées. Les effets d'autosave qui se déclenchent à l'ouverture ne
 *   renvoient donc rien.
 * - `save(data)` : n'envoie que les champs qui diffèrent de la dernière valeur
 *   enregistrée ; les champs modifiés dans la même seconde partent ensemble
 *   (avant, seul le dernier appel partait).
 *
 * Un état par positionnement : changer de positionnement n'abandonne pas
 * l'enregistrement en attente du précédent.
 */
export function useAutoSave(positioningId: string | null): {
  save: (data: Record<string, unknown>) => void;
  prime: (data: Record<string, unknown>) => void;
} {
  const statesRef = useRef<Map<string, AutoSaveState>>(new Map());

  const stateFor = useCallback((id: string): AutoSaveState => {
    let state = statesRef.current.get(id);
    if (!state) {
      state = { timer: null, pending: {}, persisted: new Map() };
      statesRef.current.set(id, state);
    }
    return state;
  }, []);

  const prime = useCallback(
    (data: Record<string, unknown>) => {
      if (!positioningId) return;
      const state = stateFor(positioningId);
      for (const [key, value] of Object.entries(data)) {
        state.persisted.set(key, snapshot(value));
        delete state.pending[key];
      }
    },
    [positioningId, stateFor],
  );

  const save = useCallback(
    (data: Record<string, unknown>) => {
      if (!positioningId) return;
      const state = stateFor(positioningId);
      for (const [key, value] of Object.entries(data)) {
        if (state.persisted.get(key) === snapshot(value)) {
          delete state.pending[key];
        } else {
          state.pending[key] = value;
        }
      }
      if (state.timer) clearTimeout(state.timer);
      state.timer = null;
      if (Object.keys(state.pending).length === 0) return;

      state.timer = setTimeout(() => {
        state.timer = null;
        const payload = state.pending;
        state.pending = {};
        for (const [key, value] of Object.entries(payload)) {
          state.persisted.set(key, snapshot(value));
        }
        fetch(`/api/positioning/${positioningId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }).catch((error) => {
          // Échec réseau : rien n'est tenu pour enregistré, la prochaine édition renverra le champ.
          for (const key of Object.keys(payload)) state.persisted.delete(key);
          console.error('Autosave error:', error);
        });
      }, AUTOSAVE_DELAY_MS);
    },
    [positioningId, stateFor],
  );

  return useMemo(() => ({ save, prime }), [save, prime]);
}
