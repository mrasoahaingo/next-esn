import type {
  ExtractedCV,
  JobPostingAnalysis,
  PositioningRubric,
  PositioningRubricCriterion,
  PositioningSkillMatch,
} from '@/lib/schema';
import { criterionState, skillMatchesForKeyPoint } from '@/lib/services/positioning-rubric-score';

// ─── Fiche de synthèse client (phase 17) ─────────────────────────────────────
// Le contenu d'une page à joindre au CV : pour chaque critère de la mission, ce
// que le CV montre, avec la citation que le code a retrouvée, et ce qui reste à
// confirmer. Construit en code à partir de l'analyse enregistrée : aucun appel
// au modèle, donc rien d'inventé ; ni score ni points. Fonctions pures.

type KeyPoint = JobPostingAnalysis['keyPoints'][number];

export type MatchSheetStatus = 'shown' | 'partly' | 'mentioned' | 'to_confirm' | 'not_shown';

export interface MatchSheetRow {
  label: string;
  /** Ce que la mission demande, en une ligne. */
  sought: string | null;
  status: MatchSheetStatus;
  statusLabel: string;
  /** La citation du CV, ou « Confirmé par le recruteur ». */
  proof: string | null;
  /** D'où vient la citation et sur quelle durée (« Radio France, Développeur back-end · 2 ans »). */
  proofSource: string | null;
}

export interface MatchSheet {
  missionTitle: string;
  client: string | null;
  candidateName: string;
  candidateHeadline: string | null;
  /** « 8 décembre 2026 ». */
  date: string;
  /** Quatre lignes au plus : ce qu'il faut retenir, les critères les plus lourds d'abord. */
  summary: { label: string; items: string[] }[];
  /** Le niveau attendu et les critères éliminatoires. */
  requirements: MatchSheetRow[];
  /** Les critères pondérés, du plus lourd au plus léger. */
  criteria: MatchSheetRow[];
}

const STATUS_LABEL: Record<MatchSheetStatus, string> = {
  shown: 'Montré',
  partly: 'En partie',
  mentioned: 'Mentionné',
  to_confirm: 'À confirmer',
  not_shown: 'Non montré',
};

const QUOTE_MAX = 200;
const SUMMARY_MAX_ITEMS = 4;

/** « 5 ans 10 mois », « 8 mois » ; `null` sans durée. */
export function formatMonthsFr(months: number | null | undefined): string | null {
  if (typeof months !== 'number' || !Number.isFinite(months) || months <= 0) return null;
  const years = Math.floor(months / 12);
  const rest = Math.round(months % 12);
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} an${years > 1 ? 's' : ''}`);
  if (rest > 0) parts.push(`${rest} mois`);
  return parts.join(' ') || null;
}

function shorten(text: string): string {
  const clean = text.replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
  return clean.length > QUOTE_MAX ? `${clean.slice(0, QUOTE_MAX - 1).trimEnd()}…` : clean;
}

function initials(first: string | undefined, last: string | undefined): string {
  const letters = [first, last].map((part) => part?.trim().charAt(0).toUpperCase()).filter(Boolean);
  return letters.length > 0 ? letters.map((l) => `${l}.`).join(' ') : 'Candidat';
}

/** Le statut d'un critère pour le client : ce que le CV montre, corrections du recruteur comprises. */
export function matchSheetStatus(criterion: PositioningRubricCriterion): { status: MatchSheetStatus; label: string } {
  const state = criterionState(criterion);
  if (criterion.level) {
    if (state === 'proven') return { status: 'shown', label: 'Atteint' };
    return state === 'absent' ? { status: 'not_shown', label: 'Non atteint' } : { status: 'to_confirm', label: 'À confirmer' };
  }
  if (criterion.tier === 'hard_constraint') {
    if (state === 'proven') return { status: 'shown', label: criterion.recruiterVerdict ? 'Confirmé' : 'Satisfait' };
    return state === 'absent' ? { status: 'not_shown', label: 'Non satisfait' } : { status: 'to_confirm', label: 'À confirmer' };
  }
  if (criterion.recruiterVerdict) {
    if (state === 'proven') return { status: 'shown', label: 'Confirmé' };
    return state === 'partial' ? { status: 'partly', label: STATUS_LABEL.partly } : { status: 'not_shown', label: STATUS_LABEL.not_shown };
  }
  switch (criterion.verdict) {
    case 'proven':
      // Jugements partagés : les points sont moyennés, le critère n'est montré qu'en partie.
      return state === 'proven' ? { status: 'shown', label: STATUS_LABEL.shown } : { status: 'partly', label: STATUS_LABEL.partly };
    case 'partial':
      return { status: 'partly', label: STATUS_LABEL.partly };
    case 'mentioned':
      return { status: 'mentioned', label: STATUS_LABEL.mentioned };
    case 'absent':
      return { status: 'not_shown', label: STATUS_LABEL.not_shown };
    default:
      return { status: 'to_confirm', label: STATUS_LABEL.to_confirm };
  }
}

function proofOf(
  criterion: PositioningRubricCriterion,
  matches: ReadonlyArray<PositioningSkillMatch>,
): Pick<MatchSheetRow, 'proof' | 'proofSource'> {
  const proven = matches.find(
    (match) => (match.evidenceStatus === 'verified' || match.evidenceStatus === 'repaired') && match.evidenceQuote?.trim(),
  );
  if (proven?.evidenceQuote) {
    const duration = proven.evidenceKind === 'practised' ? formatMonthsFr(proven.evidenceMonths) : null;
    const source = [proven.evidenceOrigin?.trim(), duration].filter(Boolean).join(' · ');
    // Espaces insécables : un guillemet ne reste jamais seul en fin ou en début de ligne.
    return { proof: `«\u00a0${shorten(proven.evidenceQuote)}\u00a0»`, proofSource: source || null };
  }
  if (criterion.recruiterVerdict && criterion.recruiterVerdict !== 'absent') {
    return { proof: 'Confirmé par le recruteur', proofSource: null };
  }
  return { proof: null, proofSource: null };
}

/**
 * Le contenu de la fiche de synthèse. `null` quand le score du positionnement n'a pas été
 * calculé sur le barème : sans verdict par critère, il n'y a rien à mettre en face des exigences.
 */
export function buildMatchSheet(input: {
  rubric: PositioningRubric | null | undefined;
  skillMatches: ReadonlyArray<PositioningSkillMatch> | null | undefined;
  /** Points clés de la mission, niveau attendu compris (`scoringKeyPoints`). */
  keyPoints: ReadonlyArray<KeyPoint> | null | undefined;
  cv: Partial<ExtractedCV> | null | undefined;
  mission: { title?: string | null; company?: string | null } | null | undefined;
  /** Réglage du gabarit : sans lui, le candidat n'apparaît que par ses initiales. */
  showCandidateName: boolean;
  /** Années d'expérience calculées (« 9 ans »). */
  yearsOfExperience?: string | null;
  date: Date;
}): MatchSheet | null {
  const { rubric } = input;
  if (!rubric || rubric.method !== 'rubric') return null;
  const skillMatches = input.skillMatches ?? [];
  const keyPointById = new Map((input.keyPoints ?? []).map((kp) => [kp.id.trim().toLowerCase(), kp]));

  const row = (criterion: PositioningRubricCriterion): MatchSheetRow => {
    const keyPoint = keyPointById.get(criterion.keyPointId.trim().toLowerCase());
    const matches = skillMatchesForKeyPoint({ id: criterion.keyPointId, label: criterion.label }, skillMatches);
    const { status, label } = matchSheetStatus(criterion);
    return {
      label: criterion.label,
      sought: keyPoint?.valueSought?.trim() || null,
      status,
      statusLabel: label,
      ...proofOf(criterion, matches),
    };
  };

  const requirements = rubric.criteria.filter((c) => c.tier === 'hard_constraint').map(row);
  const weighted = rubric.criteria
    .filter((c) => c.tier !== 'hard_constraint')
    .map((criterion, index) => ({ criterion, index }))
    .sort((a, b) => b.criterion.weight - a.criterion.weight || a.index - b.index)
    .map(({ criterion }) => row(criterion));

  const pick = (rows: MatchSheetRow[], ...statuses: MatchSheetStatus[]): string[] =>
    rows.filter((r) => statuses.includes(r.status)).map((r) => r.label).slice(0, SUMMARY_MAX_ITEMS);
  const summary = [
    { label: 'Montré par le CV', items: pick(weighted, 'shown') },
    { label: 'Montré en partie', items: pick(weighted, 'partly', 'mentioned') },
    { label: 'À confirmer avec le candidat', items: pick([...requirements, ...weighted], 'to_confirm') },
    { label: 'Non montré par le CV', items: pick([...requirements, ...weighted], 'not_shown') },
  ].filter((line) => line.items.length > 0);

  const info = input.cv?.personalInfo;
  const headline = [info?.title?.trim(), input.yearsOfExperience ? `${input.yearsOfExperience} d’expérience` : null]
    .filter(Boolean)
    .join(' · ');

  return {
    missionTitle: input.mission?.title?.trim() || 'Mission',
    client: input.mission?.company?.trim() || null,
    candidateName: input.showCandidateName
      ? [info?.firstName, info?.lastName].map((part) => part?.trim()).filter(Boolean).join(' ') || 'Candidat'
      : initials(info?.firstName, info?.lastName),
    candidateHeadline: headline || null,
    date: new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'Europe/Paris' }).format(input.date),
    summary,
    requirements,
    criteria: weighted,
  };
}
