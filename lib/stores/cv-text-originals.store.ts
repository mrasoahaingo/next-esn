import { create } from 'zustand';
import type { CvTextRewriteMode } from '@/lib/services/cv-text-rewrite.service';

/**
 * Deux versions par champ du CV retravaillé par l'IA (bouton spark de la relecture) :
 * l'**original** (le texte avant l'IA) et la version **IA**, plus le côté affiché.
 *
 * Clé = chemin du champ (`summary`, `personalInfo.title`, `experiences.2.description.1`…).
 * Passer d'un côté à l'autre range le texte courant dans le côté qu'on quitte : une retouche
 * faite sur l'une ou l'autre version n'est jamais perdue par la bascule.
 *
 * Volontairement hors de `extracted_data` : ce JSON part tel quel dans les prompts de
 * positionnement. Mémoire de session seulement (perdue au rechargement de la page).
 */
export type CvTextSide = 'original' | 'ai';

export type CvTextVersions = {
  original: string;
  ai: string;
  side: CvTextSide;
  /** Dernière intervention de l'IA sur ce champ. */
  mode: CvTextRewriteMode;
};

interface CvTextOriginalsState {
  entries: Record<string, CvTextVersions>;
  /** Pose la proposition de l'IA : `before` est le texte du champ au moment de la demande. */
  applyRewrite: (key: string, rewrite: { before: string; result: string; mode: CvTextRewriteMode }) => void;
  /**
   * Bascule sur `side` ; `current` est le texte du champ, rangé dans le côté qu'on quitte.
   * Renvoie le texte à afficher, ou `null` si rien ne change.
   */
  switchSide: (key: string, side: CvTextSide, current: string) => string | null;
  /** Oublie les versions d'une section dont les index ont bougé (ajout, suppression). */
  forgetPrefix: (prefix: string) => void;
  /** Changement de CV ou ré-extraction. */
  reset: () => void;
}

export const useCvTextOriginalsStore = create<CvTextOriginalsState>((set, get) => ({
  entries: {},
  applyRewrite: (key, { before, result, mode }) =>
    set((s) => {
      const prev = s.entries[key];
      // Depuis l'original (ou la première fois), le texte courant devient l'original ;
      // depuis la version IA, l'original ne bouge pas.
      const original = !prev || prev.side === 'original' ? before : prev.original;
      return { entries: { ...s.entries, [key]: { original, ai: result, side: 'ai', mode } } };
    }),
  switchSide: (key, side, current) => {
    const prev = get().entries[key];
    if (!prev || prev.side === side) return null;
    const next: CvTextVersions =
      side === 'original' ? { ...prev, ai: current, side } : { ...prev, original: current, side };
    set((s) => ({ entries: { ...s.entries, [key]: next } }));
    return side === 'original' ? prev.original : prev.ai;
  },
  forgetPrefix: (prefix) =>
    set((s) => {
      const keys = Object.keys(s.entries).filter((k) => k === prefix || k.startsWith(`${prefix}.`));
      if (keys.length === 0) return s;
      const next = { ...s.entries };
      for (const k of keys) delete next[k];
      return { entries: next };
    }),
  reset: () => set((s) => (Object.keys(s.entries).length === 0 ? s : { entries: {} })),
}));
