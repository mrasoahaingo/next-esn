// ─── Listes allégées ─────────────────────────────────────────────────────────
// Les listes (barre latérale, palette, /cvs, /positions) n'affichent qu'une part
// des gros JSON : l'état civil du CV, le score du positionnement, de quoi dire si
// la fiche mission est analysée. Les routes ne lisent que ces chemins JSON
// (colonnes `candidates.select`) et ces fonctions rendent la forme d'origine,
// réduite : les consommateurs gardent `c.extracted_data?.personalInfo`,
// `p.analysis?.matchScore`, `hasPersistedJobAnalysis(m.job_analysis)`.

/** Colonnes de `GET /api/candidates`. */
export const CANDIDATE_LIST_COLUMNS =
  'id, status, created_at, updated_at, original_file_url, workflow_run_id, workflow_last_error, personal_info:extracted_data->personalInfo';

/** Colonnes de `GET /api/positioning`. */
export const POSITIONING_LIST_COLUMNS =
  'id, candidate_id, mission_id, job_description, status, workflow_run_id, created_at, match_score:analysis->matchScore, candidates(id, personal_info:extracted_data->personalInfo), missions(id, title, company)';

/** Colonnes de `GET /api/missions` (sans le reste de `job_analysis` ni les colonnes internes). */
export const MISSION_LIST_COLUMNS =
  'id, title, company, job_description, created_at, updated_at, language, job_analysis_workflow_run_id, workflow_last_error, ja_level:job_analysis->expectedExpertiseLevel, ja_summary:job_analysis->executiveSummary, ja_key_points:job_analysis->keyPoints, positionings(id)';

type PersonalInfo = Record<string, unknown>;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** `{ personalInfo }` pour un CV qui en a un, `null` sinon (comme un CV pas encore extrait). */
export function toListExtractedData(personalInfo: unknown): { personalInfo: PersonalInfo } | null {
  return isObject(personalInfo) ? { personalInfo } : null;
}

export function toCandidateListItem<T extends { personal_info?: unknown }>(
  row: T,
): Omit<T, 'personal_info'> & { extracted_data: { personalInfo: PersonalInfo } | null } {
  const { personal_info, ...rest } = row;
  return { ...rest, extracted_data: toListExtractedData(personal_info) };
}

export function toPositioningListItem<
  T extends { match_score?: unknown; candidates?: { id: string; personal_info?: unknown } | null },
>(
  row: T,
): Omit<T, 'match_score' | 'candidates'> & {
  analysis: { matchScore: number } | null;
  candidates: { id: string; extracted_data: { personalInfo: PersonalInfo } | null } | null;
} {
  const { match_score, candidates, ...rest } = row;
  return {
    ...rest,
    analysis: typeof match_score === 'number' ? { matchScore: match_score } : null,
    candidates: candidates
      ? { id: candidates.id, extracted_data: toListExtractedData(candidates.personal_info) }
      : null,
  };
}

export function toMissionListItem<
  T extends {
    ja_level?: unknown;
    ja_summary?: unknown;
    ja_key_points?: unknown;
    positionings?: { id: string }[] | null;
  },
>(
  row: T,
): Omit<T, 'ja_level' | 'ja_summary' | 'ja_key_points' | 'positionings'> & {
  job_analysis: Record<string, unknown> | null;
  positioning_count: number;
} {
  const { ja_level, ja_summary, ja_key_points, positionings, ...rest } = row;
  const jobAnalysis: Record<string, unknown> = {};
  if (ja_level != null) jobAnalysis.expectedExpertiseLevel = ja_level;
  if (ja_summary != null) jobAnalysis.executiveSummary = ja_summary;
  if (ja_key_points != null) jobAnalysis.keyPoints = ja_key_points;
  return {
    ...rest,
    job_analysis: Object.keys(jobAnalysis).length > 0 ? jobAnalysis : null,
    positioning_count: positionings?.length ?? 0,
  };
}
