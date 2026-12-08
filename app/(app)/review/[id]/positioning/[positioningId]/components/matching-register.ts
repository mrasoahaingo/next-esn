/**
 * Le Registre du matching (phase 16) : les lignes du tableau « Barème de la mission », à
 * partir du barème calculé (`analysis.rubric`), des entrées de l'analyse, des points clés
 * de la mission et du CV. Fonctions pures, testées dans `matching-register.test.ts`.
 */

import type {
  ExtractedCV,
  JobPostingAnalysis,
  PositioningRubric,
  PositioningRubricCriterion,
  PositioningRubricVerdict,
  PositioningSkillMatch,
} from '@/lib/schema';
import { tokenizeEvidenceText } from '@/lib/services/positioning-evidence';
import {
  criterionState,
  skillMatchesForKeyPoint,
  type CriterionState,
} from '@/lib/services/positioning-rubric-score';
import { evidenceKindLabel, evidenceOf } from './skill-point';

type KeyPoint = JobPostingAnalysis['keyPoints'][number];

export const REGISTER_STATES: CriterionState[] = ['proven', 'partial', 'absent'];

const TIER_LABEL: Record<NonNullable<PositioningRubricCriterion['tier']>, string> = {
  hard_constraint: 'Éliminatoire',
  must_have: 'Indispensable',
  should_have: 'Souhaité',
  nice_to_have: 'Bonus',
};

const STATE_LABEL: Record<CriterionState, string> = { proven: 'Prouvé', partial: 'Partiel', absent: 'Absent' };
const GATE_STATE_LABEL: Record<CriterionState, string> = {
  proven: 'Satisfait',
  partial: 'À vérifier',
  absent: 'Non satisfait',
};

const VERDICT_LABEL: Record<PositioningRubricVerdict, string> = {
  proven: 'Prouvé',
  partial: 'Partiel',
  mentioned: 'Mentionné',
  unproven: 'Non prouvé',
  absent: 'Absent',
  unassessed: 'Non évalué',
};

/** Le libellé d'une position du sélecteur : un éliminatoire se dit « satisfait », pas « prouvé ». */
export function registerStateLabel(state: CriterionState, isGate: boolean): string {
  return (isGate ? GATE_STATE_LABEL : STATE_LABEL)[state];
}

/** « 9 », « 2,5 » : les points d'un critère, à la française. */
export function formatRegisterPoints(points: number): string {
  return Number.isInteger(points) ? String(points) : points.toFixed(1).replace('.', ',');
}

export interface RegisterContext {
  /** « Assurances Mérival · Référente technique · 03/2021 → aujourd'hui ». */
  title: string;
  /** La ligne citée et ses voisines dans l'expérience. */
  lines: { text: string; cited: boolean }[];
}

export interface RegisterEvidence {
  quote: string;
  /** D'où vient la citation (« Néoflux, Développeuse back-end »). */
  origin: string | null;
  /** Ce qu'elle vaut (« Pratiqué, 5 ans 10 mois »). */
  kind: string | null;
  /** La citation a été remplacée par le passage réel du CV. */
  repaired: boolean;
  context: RegisterContext | null;
}

export interface RegisterRow {
  keyPointId: string;
  label: string;
  /** Ce que la mission demande, en une ligne. */
  sought: string | null;
  tierLabel: string;
  isGate: boolean;
  state: CriterionState;
  /** Sous le sélecteur : la nuance de l'analyse, ou la trace d'une correction. */
  nuance: string | null;
  corrected: boolean;
  points: number;
  maxPoints: number;
  evidences: RegisterEvidence[];
  /** Ce que l'analyse en dit. */
  comment: string | null;
  note: string | null;
}

export interface RegisterSegment {
  keyPointId: string;
  label: string;
  /** Largeur du segment : la part du critère dans le score, en pourcentage. */
  widthPercent: number;
  /** Part des points obtenue, de 0 à 1. */
  factor: number;
  state: CriterionState;
  points: number;
  maxPoints: number;
}

const isGate = (criterion: PositioningRubricCriterion): boolean => criterion.tier === 'hard_constraint';
const comparable = (text: string): string => tokenizeEvidenceText(text).join(' ');

/** Les lignes voisines d'une citation dans l'expérience qui la porte ; `null` hors expérience. */
export function locateEvidenceContext(cv: ExtractedCV | null | undefined, quote: string): RegisterContext | null {
  const wanted = comparable(quote);
  if (!cv || !wanted) return null;
  for (const exp of cv.experiences ?? []) {
    const lines = (exp.description ?? []).filter((line) => typeof line === 'string');
    const index = lines.findIndex((line) => {
      const text = comparable(line);
      return text === wanted || ` ${text} `.includes(` ${wanted} `);
    });
    if (index === -1) continue;
    const period = [exp.startDate, exp.isCurrent ? 'aujourd’hui' : exp.endDate].filter(Boolean).join(' → ');
    return {
      title: [exp.company, exp.role, period].map((part) => part?.trim()).filter(Boolean).join(' · '),
      lines: lines
        .map((text, i) => ({ text, cited: i === index, near: Math.abs(i - index) <= 1 }))
        .filter((line) => line.near)
        .map(({ text, cited }) => ({ text, cited })),
    };
  }
  return null;
}

/** « Jugements partagés (prouvé, partiel, prouvé) : points moyennés » quand les jugements de l'analyse diffèrent. */
function splitNuance(criterion: PositioningRubricCriterion): string | null {
  if (!criterion.judgements || criterion.judgements.length < 2) return null;
  const verdicts = criterion.judgements.map((verdict) => VERDICT_LABEL[verdict].toLowerCase()).join(', ');
  return criterion.tier === 'hard_constraint'
    ? `Jugements partagés (${verdicts})`
    : `Jugements partagés (${verdicts}) : points moyennés`;
}

function nuanceFor(criterion: PositioningRubricCriterion): string | null {
  if (criterion.recruiterVerdict) {
    return `Corrigé par vous · l’analyse disait « ${VERDICT_LABEL[criterion.verdict]} »`;
  }
  const parts = [verdictNuance(criterion), splitNuance(criterion)].filter(Boolean);
  return parts.length > 0 ? parts.join(' · ') : null;
}

function verdictNuance(criterion: PositioningRubricCriterion): string | null {
  switch (criterion.verdict) {
    case 'mentioned':
      return isGate(criterion)
        ? 'Mentionné dans le CV, sans expérience qui le montre'
        : 'Mentionné, sans expérience qui le montre : moitié des points';
    case 'unproven':
      return 'Citation introuvable dans le CV : aucun point';
    case 'unassessed':
      return 'Non évalué par l’analyse';
    case 'absent':
      return isGate(criterion) ? 'Le CV n’en dit rien' : null;
    default:
      return null;
  }
}

function evidencesOf(matches: ReadonlyArray<PositioningSkillMatch>, cv: ExtractedCV | null | undefined): RegisterEvidence[] {
  const seen = new Set<string>();
  const out: RegisterEvidence[] = [];
  for (const match of matches) {
    if (match.evidenceStatus === 'rejected') continue;
    const quote = evidenceOf(match.evidenceQuote);
    if (!quote || seen.has(quote)) continue;
    seen.add(quote);
    out.push({
      quote,
      origin: match.evidenceOrigin?.trim() || null,
      kind: evidenceKindLabel(match.evidenceKind, match.evidenceMonths),
      repaired: match.evidenceStatus === 'repaired',
      context: locateEvidenceContext(cv, quote),
    });
  }
  return out;
}

/** Les lignes du tableau, éliminatoires d'abord, dans l'ordre du barème calculé. */
export function buildRegisterRows(input: {
  rubric: PositioningRubric | null | undefined;
  skillMatches: ReadonlyArray<PositioningSkillMatch> | null | undefined;
  keyPoints?: ReadonlyArray<KeyPoint> | null;
  cv?: ExtractedCV | null;
}): RegisterRow[] {
  const { rubric } = input;
  if (!rubric || rubric.method !== 'rubric') return [];
  const skillMatches = input.skillMatches ?? [];
  const keyPointById = new Map((input.keyPoints ?? []).map((kp) => [kp.id.trim().toLowerCase(), kp]));

  return rubric.criteria.map((criterion) => {
    const keyPoint = keyPointById.get(criterion.keyPointId.trim().toLowerCase());
    const matches = skillMatchesForKeyPoint({ id: criterion.keyPointId, label: criterion.label }, skillMatches);
    const lead = matches[0];
    return {
      keyPointId: criterion.keyPointId,
      label: criterion.label,
      sought: keyPoint?.valueSought?.trim() || keyPoint?.roleInMission?.trim() || null,
      tierLabel: criterion.tier ? TIER_LABEL[criterion.tier] : 'Pondéré',
      isGate: isGate(criterion),
      state: criterionState(criterion),
      nuance: nuanceFor(criterion),
      corrected: !!criterion.recruiterVerdict,
      points: criterion.points,
      maxPoints: criterion.maxPoints,
      evidences: evidencesOf(matches, input.cv),
      comment: lead?.comment?.trim() || null,
      note: lead?.note?.trim() || null,
    };
  });
}

/** La somme, critère par critère : un segment par critère pondéré, large comme son poids. */
export function buildRegisterSegments(rubric: PositioningRubric | null | undefined): RegisterSegment[] {
  if (!rubric || rubric.method !== 'rubric') return [];
  return rubric.criteria
    .filter((criterion) => !isGate(criterion))
    .map((criterion) => ({
      keyPointId: criterion.keyPointId,
      label: criterion.label,
      widthPercent: criterion.weight * 100,
      factor: criterion.factor,
      state: criterionState(criterion),
      points: criterion.points,
      maxPoints: criterion.maxPoints,
    }));
}

/** Nombre de verdicts corrigés par le recruteur. */
export function countRegisterCorrections(rubric: PositioningRubric | null | undefined): number {
  return rubric?.criteria.filter((criterion) => criterion.recruiterVerdict).length ?? 0;
}
