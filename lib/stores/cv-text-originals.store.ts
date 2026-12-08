import { create } from 'zustand';

/**
 * Textes d'origine des champs du CV retravaillés par l'IA (bouton spark de la relecture).
 *
 * Clé = chemin du champ (`summary`, `personalInfo.title`, `experiences.2.description.1`…).
 * On garde la PREMIÈRE valeur vue avant une intervention de l'IA : après plusieurs
 * reformulations, « Restaurer l'original » revient toujours au texte extrait.
 *
 * Volontairement hors de `extracted_data` : ce JSON part tel quel dans les prompts de
 * positionnement. Mémoire de session seulement (perdue au rechargement de la page).
 */
interface CvTextOriginalsState {
  originals: Record<string, string>;
  /** Mémorise l'original d'un champ s'il ne l'est pas déjà. */
  remember: (key: string, original: string) => void;
  /** Oublie l'original d'un champ (après restauration). */
  forget: (key: string) => void;
  /** Oublie les originaux d'une section dont les index ont bougé (ajout, suppression). */
  forgetPrefix: (prefix: string) => void;
  /** Changement de CV ou ré-extraction. */
  reset: () => void;
}

export const useCvTextOriginalsStore = create<CvTextOriginalsState>((set) => ({
  originals: {},
  remember: (key, original) =>
    set((s) => (key in s.originals ? s : { originals: { ...s.originals, [key]: original } })),
  forget: (key) =>
    set((s) => {
      if (!(key in s.originals)) return s;
      const next = { ...s.originals };
      delete next[key];
      return { originals: next };
    }),
  forgetPrefix: (prefix) =>
    set((s) => {
      const keys = Object.keys(s.originals).filter((k) => k === prefix || k.startsWith(`${prefix}.`));
      if (keys.length === 0) return s;
      const next = { ...s.originals };
      for (const k of keys) delete next[k];
      return { originals: next };
    }),
  reset: () => set((s) => (Object.keys(s.originals).length === 0 ? s : { originals: {} })),
}));
