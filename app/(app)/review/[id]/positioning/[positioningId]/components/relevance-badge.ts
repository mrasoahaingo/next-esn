/**
 * Pastilles de l'analyse de matching (DESIGN.md § Révision v2) : un niveau de
 * pertinence ou de fiabilité → ton `StatusBadge` + libellé. Fonctions pures,
 * testées dans `relevance-badge.test.ts`.
 */

import type { StatusTone } from '@/components/app/status-badge';
import type { PositioningRubric } from '@/lib/schema';
import { criterionState } from '@/lib/services/positioning-rubric-score';
import { normalizeRelevance, type SkillRelevance } from './matching-readout';

export type RelevanceBadge = { label: string; tone: StatusTone };

const RELEVANCE_TONE: Record<SkillRelevance, StatusTone> = {
  strong: 'ok',
  partial: 'warn',
  missing: 'err',
};

const SKILL_LABEL: Record<SkillRelevance, string> = {
  strong: 'Fort',
  partial: 'Partiel',
  missing: 'Manquant',
};

const EXPERIENCE_LABEL: Record<SkillRelevance, string> = {
  strong: 'Forte',
  partial: 'Moyenne',
  missing: 'Faible',
};

/** Compétence : « Fort » / « Partiel » / « Manquant » (schéma `strong/partial/missing`). */
export function skillRelevanceBadge(relevance: string | undefined): RelevanceBadge | null {
  const level = normalizeRelevance(relevance);
  if (!level) return null;
  return { label: SKILL_LABEL[level], tone: RELEVANCE_TONE[level] };
}

/** Expérience : pertinence « Forte » / « Moyenne » / « Faible » (schéma `high/medium/low`). */
export function experienceRelevanceBadge(relevance: string | undefined): RelevanceBadge | null {
  const level = normalizeRelevance(relevance);
  if (!level) return null;
  return { label: EXPERIENCE_LABEL[level], tone: RELEVANCE_TONE[level] };
}

/** Fiabilité du score : « Fiabilité élevée » en `ok`, moyenne en `warn`, faible en `err`, absente en `neutral`. */
export function confidenceBadge(
  confidence: 'low' | 'medium' | 'high' | null | undefined,
): RelevanceBadge {
  switch (confidence) {
    case 'high':
      return { label: 'Fiabilité élevée', tone: 'ok' };
    case 'medium':
      return { label: 'Fiabilité moyenne', tone: 'warn' };
    case 'low':
      return { label: 'Fiabilité faible', tone: 'err' };
    default:
      return { label: 'Fiabilité non évaluée', tone: 'neutral' };
  }
}

/** « 12 fortes sur 15 » pour le compteur du panneau Compétences ; `null` sans compétence évaluée. */
export function formatStrongSkillsCount({ strong, total }: { strong: number; total: number }): string | null {
  if (total <= 0) return null;
  return `${strong} forte${strong > 1 ? 's' : ''} sur ${total}`;
}

/** Nombre + nom accordé (« 1 lacune », « 3 lacunes ») ; `null` à zéro quand `zero` n'est pas fourni. */
export function formatCount(count: number, singular: string, plural: string, zero?: string): string | null {
  if (count <= 0) return zero ?? null;
  return `${count} ${count > 1 ? plural : singular}`;
}

// ─── Méthode du score (phase 15) ─────────────────────────────────────────────

export type ScoreMethodLine = {
  /** D'où vient le score, en une phrase. */
  text: string;
  /** Décision portée par les critères éliminatoires, quand la mission en a. */
  gates: RelevanceBadge | null;
};

/**
 * La ligne sous le score : calculé sur le barème (et sur combien de critères prouvés), ou
 * estimé par le modèle et pourquoi. `null` pour une analyse antérieure à la phase 15.
 */
export function scoreMethodLine(rubric: PositioningRubric | null | undefined): ScoreMethodLine | null {
  if (!rubric) return null;
  const gateStates = rubric.criteria.filter((c) => c.tier === 'hard_constraint' && !c.level).map(criterionState);
  const failed = gateStates.filter((state) => state === 'absent').length;
  const toCheck = gateStates.filter((state) => state === 'partial').length;
  const many = (n: number, rest: string): string => `${n} critère${n > 1 ? 's' : ''} éliminatoire${n > 1 ? 's' : ''} ${rest}`;
  const gates: RelevanceBadge | null =
    gateStates.length === 0
      ? null
      : failed > 0
        ? { label: many(failed, failed > 1 ? 'non satisfaits' : 'non satisfait'), tone: 'err' }
        : toCheck > 0
          ? { label: many(toCheck, 'à vérifier'), tone: 'warn' }
          : { label: gateStates.length > 1 ? 'Critères éliminatoires prouvés' : 'Critère éliminatoire prouvé', tone: 'ok' };

  if (rubric.method === 'rubric') {
    const weighted = rubric.criteria.filter((c) => c.tier !== 'hard_constraint');
    const withProof = weighted.filter((c) => c.factor > 0).length;
    const capped =
      typeof rubric.scoreBeforeCap === 'number'
        ? ` Le barème donne ${rubric.scoreBeforeCap} points ; le niveau attendu n’étant pas atteint, le score est plafonné à ${rubric.score}.`
        : '';
    return {
      text: `Calculé sur le barème de la mission : ${withProof} critère${withProof > 1 ? 's' : ''} sur ${weighted.length} avec une preuve retrouvée dans le CV.${capped}`,
      gates,
    };
  }
  if (rubric.reason === 'low_coverage') {
    const percent = Math.round((rubric.coverage ?? 0) * 100);
    return {
      text: `Estimé par le modèle : l’analyse n’a évalué que ${percent} % du barème de la mission. Relancez-la pour obtenir un score calculé.`,
      gates: null,
    };
  }
  return { text: 'Estimé par le modèle : la mission n’a pas de barème pondéré.', gates: null };
}

/** La décision portée par les critères éliminatoires, en pastille. */
export function decisionBadge(decision: PositioningRubric['decision'] | null | undefined): RelevanceBadge | null {
  switch (decision) {
    case 'presentable':
      return { label: 'Présentable', tone: 'ok' };
    case 'to_check':
      return { label: 'Présentable sous réserve', tone: 'warn' };
    case 'blocked':
      return { label: 'Écarté par le recruteur', tone: 'err' };
    default:
      return null;
  }
}
