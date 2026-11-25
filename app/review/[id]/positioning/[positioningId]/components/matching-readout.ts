/**
 * Lecture du matching : regroupement des compétences par catégorie et taux de
 * couverture (barres, une teinte, segments par clarté), points des radars par
 * catégorie et barres de pertinence des expériences, pour le panneau de l'étape 1.
 * Fonctions pures, sans React ni recharts, testées dans `matching-readout.test.ts`.
 */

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
  score: number;
  level: SkillRelevance;
  /** Couleur de statut : jeton CSS, jamais une valeur en dur. */
  fill: string;
};

const EXPERIENCE_FILL: Record<SkillRelevance, string> = {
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
      score: RELEVANCE_SCORE[level],
      level,
      fill: EXPERIENCE_FILL[level],
    });
  }
  return bars;
}
