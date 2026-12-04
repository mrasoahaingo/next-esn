/**
 * Lecture du matching : compétences regroupées par catégorie (couverture et pastilles
 * colorées par statut), points des radars par catégorie (sommets colorés par statut),
 * barres de pertinence des expériences et frise temporelle des expériences, pour le
 * panneau de l'étape 1. Une couleur par statut (`success` / `warning` / `destructive`),
 * la même que les pastilles du tableau de gauche.
 * Fonctions pures, sans React ni recharts, testées dans `matching-readout.test.ts`.
 */

import { extractYearMonthsFromDateString } from '@/lib/utils/cv-date-years';

export type SkillRelevance = 'strong' | 'partial' | 'missing';

export type ReadoutSkill = {
  skill?: string;
  category?: string;
  relevance?: string;
};

export type CategoryCoverage = {
  category: string;
  strong: number;
  partial: number;
  missing: number;
  total: number;
  /** Couverture 0–100 : fort = 1, partiel = 0,5, manquant = 0. */
  coveragePercent: number;
};

export const DEFAULT_SKILL_CATEGORY = 'Autres';

/** Les deux vocabulaires du schéma (`strong/partial/missing`, `high/medium/low`) ramenés à trois niveaux. */
export function normalizeRelevance(relevance: string | undefined): SkillRelevance | null {
  switch (relevance) {
    case 'strong':
    case 'high':
      return 'strong';
    case 'partial':
    case 'medium':
      return 'partial';
    case 'missing':
    case 'low':
      return 'missing';
    default:
      return null;
  }
}

/** Ordre commun aux barres de couverture et aux radars : total décroissant, puis alphabétique français. */
function compareCategories(
  a: { category: string; total: number },
  b: { category: string; total: number },
): number {
  return b.total - a.total || a.category.localeCompare(b.category, 'fr');
}

export function computeCategoryCoverage(skills: ReadonlyArray<ReadoutSkill>): CategoryCoverage[] {
  const byCategory = new Map<string, CategoryCoverage>();

  for (const s of skills) {
    const level = normalizeRelevance(s.relevance);
    if (!level) continue;
    const category = s.category?.trim() || DEFAULT_SKILL_CATEGORY;
    const row =
      byCategory.get(category) ??
      { category, strong: 0, partial: 0, missing: 0, total: 0, coveragePercent: 0 };
    row[level] += 1;
    row.total += 1;
    byCategory.set(category, row);
  }

  const rows = [...byCategory.values()].map((row) => ({
    ...row,
    coveragePercent: row.total === 0 ? 0 : Math.round(((row.strong + row.partial * 0.5) / row.total) * 100),
  }));

  return rows.sort(compareCategories);
}

export function countStrongSkills(skills: ReadonlyArray<ReadoutSkill>): { strong: number; total: number } {
  let strong = 0;
  let total = 0;
  for (const s of skills) {
    const level = normalizeRelevance(s.relevance);
    if (!level) continue;
    total += 1;
    if (level === 'strong') strong += 1;
  }
  return { strong, total };
}

// ─── Radars par catégorie et pertinence des expériences ──────────────────────

/** En dessous, une catégorie se lit en liste à pastilles plutôt qu'en radar. */
export const RADAR_MIN_SKILLS = 3 as const;
/** Longueur maximale d'un libellé d'axe de radar. */
export const RADAR_LABEL_MAX = 18 as const;
/** Longueur maximale d'un libellé d'axe du graphique des expériences. */
export const BAR_LABEL_MAX = 25 as const;

const RELEVANCE_SCORE: Record<SkillRelevance, number> = {
  strong: 100,
  partial: 60,
  missing: 20,
};

/** Niveau de pertinence → score 0–100 pour les axes des graphiques ; 0 si inconnu. */
export function relevanceToScore(relevance: string | undefined): number {
  const level = normalizeRelevance(relevance);
  return level ? RELEVANCE_SCORE[level] : 0;
}

/** Libellé nettoyé et borné à `maxLen` caractères, ellipse comprise. */
export function truncateLabel(label: string | undefined, maxLen: number = BAR_LABEL_MAX): string {
  const trimmed = label?.trim() ?? '';
  if (trimmed.length <= maxLen) return trimmed;
  return `${trimmed.slice(0, maxLen - 1).trimEnd()}…`;
}

export type RadarPoint = {
  /** Nom complet, pour l'info-bulle et la liste de repli. */
  skill: string;
  /** Libellé d'axe borné à `RADAR_LABEL_MAX`. */
  label: string;
  score: number;
  relevance: SkillRelevance;
};

export type SkillCategoryGroup = {
  category: string;
  points: RadarPoint[];
  strong: number;
  total: number;
  /** `true` à partir de `RADAR_MIN_SKILLS` compétences évaluées. */
  hasRadar: boolean;
};

/** Compétences regroupées par catégorie, dans le même ordre que `computeCategoryCoverage`. */
export function groupSkillsByCategory(skills: ReadonlyArray<ReadoutSkill>): SkillCategoryGroup[] {
  const byCategory = new Map<string, SkillCategoryGroup>();

  for (const s of skills) {
    const level = normalizeRelevance(s.relevance);
    if (!level) continue;
    const skill = s.skill?.trim();
    if (!skill) continue;
    const category = s.category?.trim() || DEFAULT_SKILL_CATEGORY;
    const group =
      byCategory.get(category) ?? { category, points: [], strong: 0, total: 0, hasRadar: false };
    group.points.push({
      skill,
      label: truncateLabel(skill, RADAR_LABEL_MAX),
      score: RELEVANCE_SCORE[level],
      relevance: level,
    });
    group.total += 1;
    if (level === 'strong') group.strong += 1;
    byCategory.set(category, group);
  }

  return [...byCategory.values()]
    .map((group) => ({ ...group, hasRadar: group.total >= RADAR_MIN_SKILLS }))
    .sort(compareCategories);
}

export type ExperienceBar = {
  /** Libellé d'axe borné à `BAR_LABEL_MAX`. */
  name: string;
  /** Nom complet, pour l'info-bulle. */
  experience: string;
  /** Deux lignes d'axe : rôle, puis « entreprise · années ». */
  label: ExperienceLabel;
  score: number;
  level: SkillRelevance;
  /** Couleur de statut : jeton CSS, jamais une valeur en dur. */
  fill: string;
};

/** Couleur de statut par niveau de pertinence : jetons CSS, partagés par les pastilles, les sommets du radar et la frise. */
export const RELEVANCE_FILL: Record<SkillRelevance, string> = {
  strong: 'var(--success)',
  partial: 'var(--warning)',
  missing: 'var(--destructive)',
};

/** Une barre par expérience évaluée, dans l'ordre d'entrée, colorée par statut. */
export function buildExperienceBars(
  experiences: ReadonlyArray<{ experience?: string; relevance?: string }>,
): ExperienceBar[] {
  const bars: ExperienceBar[] = [];
  for (const e of experiences) {
    const level = normalizeRelevance(e.relevance);
    if (!level) continue;
    const experience = e.experience?.trim();
    if (!experience) continue;
    bars.push({
      name: truncateLabel(experience, BAR_LABEL_MAX),
      experience,
      label: splitExperienceLabel(experience),
      score: RELEVANCE_SCORE[level],
      level,
      fill: RELEVANCE_FILL[level],
    });
  }
  return bars;
}

// ─── Repli : un seul radar quand aucune catégorie n'atteint le seuil ─────────

/** Titre du radar global, quand aucune catégorie n'a assez de compétences pour le sien. */
export const ALL_SKILLS_CATEGORY = 'Toutes les compétences';

/**
 * Groupes à tracer : les groupes par catégorie si au moins l'un d'eux a un radar ;
 * sinon, un seul radar sur toutes les compétences (à partir de `RADAR_MIN_SKILLS`),
 * pour que la lecture graphique existe même quand l'IA découpe en petites catégories.
 */
export function selectRadarGroups(groups: ReadonlyArray<SkillCategoryGroup>): SkillCategoryGroup[] {
  if (groups.some((g) => g.hasRadar)) return [...groups];
  const points = groups.flatMap((g) => g.points);
  if (points.length < RADAR_MIN_SKILLS) return [...groups];
  return [
    {
      category: ALL_SKILLS_CATEGORY,
      points,
      strong: groups.reduce((n, g) => n + g.strong, 0),
      total: points.length,
      hasRadar: true,
    },
  ];
}

// ─── Libellé d'axe des expériences sur deux lignes ───────────────────────────

/** Longueur maximale de la ligne « rôle » d'un libellé d'expérience. */
export const EXPERIENCE_ROLE_MAX = 22 as const;
/** Longueur maximale de la ligne « entreprise · années ». */
export const EXPERIENCE_DETAIL_MAX = 30 as const;

export type ExperienceLabel = {
  /** Intitulé du poste, borné à `EXPERIENCE_ROLE_MAX`. */
  role: string;
  /** « Entreprise · 2021 → 2023 », borné à `EXPERIENCE_DETAIL_MAX` (« Radio France · 2023 → présent » tient) ; vide si rien à dire. */
  detail: string;
};

type ExperienceParts = {
  /** Intitulé du poste, non tronqué. */
  role: string;
  /** Entreprise, non tronquée ; vide sans « @ ». */
  company: string;
  /** Partie parenthésée brute, « ( » comprise ; vide sans parenthèse. */
  parens: string;
  /** « 2021 → 2023 », « 2023 → présent », « 2021 » ; vide sans repère. */
  years: string;
};

/** « Rôle @ Entreprise (Octobre 2021 → Janvier 2023) » découpé, sans troncature. */
function splitExperienceParts(experience: string): ExperienceParts {
  const trimmed = experience.trim();
  const parenStart = trimmed.indexOf('(');
  const head = (parenStart === -1 ? trimmed : trimmed.slice(0, parenStart)).trim();
  const parens = parenStart === -1 ? '' : trimmed.slice(parenStart);

  const at = head.indexOf(' @ ');
  const role = at === -1 ? head : head.slice(0, at).trim();
  const company = at === -1 ? '' : head.slice(at + 3).trim();

  const marks = parens.match(/\d{4}|présent|aujourd'hui|en cours/gi) ?? [];
  const years =
    marks.length === 0
      ? ''
      : marks.length === 1
        ? marks[0]
        : `${marks[0]} → ${marks[marks.length - 1]}`;

  return { role, company, parens, years };
}

/**
 * « Rôle @ Entreprise (Octobre 2021 → Janvier 2023) » → deux lignes courtes :
 * le rôle, puis l'entreprise et les années. Sans « @ », tout le libellé fait office de rôle.
 */
export function splitExperienceLabel(experience: string): ExperienceLabel {
  const { role, company, years } = splitExperienceParts(experience);
  const detail = [company, years].filter(Boolean).join(' · ');
  return {
    role: truncateLabel(role, EXPERIENCE_ROLE_MAX),
    detail: truncateLabel(detail, EXPERIENCE_DETAIL_MAX),
  };
}

/** « présent », « aujourd’hui », « en cours » (sans diacritiques : « present » passe aussi). */
const ONGOING_PATTERN = /present|aujourd.hui|en cours/i;

function stripDiacritics(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

/**
 * Période d'une expérience en index de mois (`année * 12 + mois`, mois 0-based), lue dans
 * la parenthèse du libellé (ou dans tout le libellé sans parenthèse). Mois inconnu : janvier
 * au début, décembre à la fin ; « présent » → mois de `referenceDate` ; une seule date → son
 * année entière. `null` sans date.
 */
export function parseExperiencePeriod(
  experience: string,
  referenceDate: Date,
): { start: number; end: number } | null {
  const { parens } = splitExperienceParts(experience);
  const source = parens || experience;
  const dates = extractYearMonthsFromDateString(source);
  if (dates.length === 0) return null;

  const first = dates[0];
  const start = first.year * 12 + (first.month ?? 0);

  let end: number;
  if (ONGOING_PATTERN.test(stripDiacritics(source))) {
    end = referenceDate.getUTCFullYear() * 12 + referenceDate.getUTCMonth();
  } else if (dates.length >= 2) {
    const last = dates[dates.length - 1];
    end = last.year * 12 + (last.month ?? 11);
  } else {
    end = first.year * 12 + 11;
  }

  return start <= end ? { start, end } : { start: end, end: start };
}

/** Largeur minimale d'un segment de la frise, en pourcentage, pour qu'un mois reste visible. */
export const TIMELINE_MIN_WIDTH_PERCENT = 1.5 as const;
/** Nombre maximal de repères d'années sur la règle de la frise. */
export const TIMELINE_MAX_TICKS = 8 as const;

export type TimelineRow = {
  /** Nom complet, pour l'info-bulle. */
  experience: string;
  label: ExperienceLabel;
  level: SkillRelevance;
  /** Couleur de statut : jeton CSS. */
  fill: string;
  /** Index de mois de début. */
  start: number;
  /** Index de mois de fin (inclus). */
  end: number;
  leftPercent: number;
  widthPercent: number;
  /** Texte accessible : « Rôle, Entreprise, 2021 → 2023, pertinence forte ». */
  description: string;
};

export type YearTick = { year: number; percent: number };

export type ExperienceTimeline = {
  rows: TimelineRow[];
  /** Premier mois de la frise (index). */
  from: number;
  /** Dernier mois de la frise (index, inclus). */
  to: number;
  yearTicks: YearTick[];
};

const RELEVANCE_DESCRIPTION: Record<SkillRelevance, string> = {
  strong: 'forte',
  partial: 'moyenne',
  missing: 'faible',
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Frise temporelle des expériences : une ligne par barre, dans l'ordre d'entrée, placée en
 * pourcentage de la période couverte. `null` sans barre ou dès qu'une période ne se lit pas
 * (le graphique en barres sert alors de repli).
 */
export function buildExperienceTimeline(
  bars: ReadonlyArray<ExperienceBar>,
  referenceDate: Date,
): ExperienceTimeline | null {
  if (bars.length === 0) return null;

  const periods: Array<{ bar: ExperienceBar; start: number; end: number }> = [];
  for (const bar of bars) {
    const period = parseExperiencePeriod(bar.experience, referenceDate);
    if (!period) return null;
    periods.push({ bar, ...period });
  }

  const from = Math.min(...periods.map((p) => p.start));
  const to = Math.max(...periods.map((p) => p.end));
  const span = Math.max(1, to - from + 1);

  const rows: TimelineRow[] = periods.map(({ bar, start, end }) => {
    const { role, company, years } = splitExperienceParts(bar.experience);
    const subject = [role, company, years].filter(Boolean).join(', ');
    return {
      experience: bar.experience,
      label: bar.label,
      level: bar.level,
      fill: bar.fill,
      start,
      end,
      leftPercent: round2(((start - from) / span) * 100),
      widthPercent: Math.max(TIMELINE_MIN_WIDTH_PERCENT, round2(((end - start + 1) / span) * 100)),
      description: `${subject}, pertinence ${RELEVANCE_DESCRIPTION[bar.level]}`,
    };
  });

  const allTicks: YearTick[] = [];
  for (let year = Math.ceil(from / 12); year * 12 <= to; year += 1) {
    allTicks.push({ year, percent: round2(((year * 12 - from) / span) * 100) });
  }
  const step = allTicks.length > TIMELINE_MAX_TICKS ? Math.ceil(allTicks.length / TIMELINE_MAX_TICKS) : 1;
  const yearTicks = allTicks.filter((_tick, index) => index % step === 0);

  return { rows, from, to, yearTicks };
}

export type SkillDot = { skill: string; relevance: SkillRelevance };

export type CategoryDots = CategoryCoverage & { dots: SkillDot[] };

const DOT_ORDER: Record<SkillRelevance, number> = { strong: 0, partial: 1, missing: 2 };

/** Nom affiché pour une compétence évaluée sans intitulé. */
const UNNAMED_SKILL = 'Compétence sans nom';

/**
 * Lignes de `computeCategoryCoverage` (même ordre, mêmes compteurs), chacune avec ses
 * pastilles triées fort → partiel → manquant (ordre d'entrée conservé à niveau égal).
 */
export function buildCategoryDots(skills: ReadonlyArray<ReadoutSkill>): CategoryDots[] {
  const dotsByCategory = new Map<string, SkillDot[]>();
  for (const s of skills) {
    const relevance = normalizeRelevance(s.relevance);
    if (!relevance) continue;
    const category = s.category?.trim() || DEFAULT_SKILL_CATEGORY;
    const dots = dotsByCategory.get(category) ?? [];
    dots.push({ skill: s.skill?.trim() || UNNAMED_SKILL, relevance });
    dotsByCategory.set(category, dots);
  }

  return computeCategoryCoverage(skills).map((row) => ({
    ...row,
    dots: [...(dotsByCategory.get(row.category) ?? [])].sort(
      (a, b) => DOT_ORDER[a.relevance] - DOT_ORDER[b.relevance],
    ),
  }));
}
