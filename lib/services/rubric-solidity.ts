import type { JobPostingAnalysis } from '@/lib/schema';
import { expertiseLevelKeyPoint, rubricWeights } from '@/lib/services/positioning-rubric-score';

// ─── Solidité du barème d'une mission (phase 18) ─────────────────────────────
// Un score calculé ne vaut que ce que vaut le barème. Ces fonctions disent, sans appel au
// modèle, quand la fiche ne permet pas un barème fiable, et quoi demander au client.
// Seuils calés sur les missions réelles de la base de dev (2026-12-08). Fonctions pures.

/** Sous ce nombre de critères pondérés, chaque verdict déplace le score de vingt points ou plus. */
export const SOLIDITY_MIN_CRITERIA = 5;
/** Sous ce nombre de mots, la fiche ne dit presque rien du poste. */
export const SOLIDITY_MIN_WORDS = 80;
/** Part du score à partir de laquelle un seul critère pèse trop. */
export const SOLIDITY_MAX_SINGLE_WEIGHT = 0.4;
/** Part du score sur des critères qui se prouvent mal sur un CV, à partir de laquelle on le dit. */
export const SOLIDITY_MAX_HARD_TO_PROVE_WEIGHT = 0.3;

export type RubricSolidityLevel = 'solid' | 'fragile' | 'poor';

export type RubricSolidityIssueCode =
  | 'no_rubric'
  | 'few_criteria'
  | 'short_posting'
  | 'no_gate'
  | 'level_unclear'
  | 'concentrated'
  | 'hard_to_prove';

export type RubricSolidityIssue = {
  code: RubricSolidityIssueCode;
  /** Un signal lourd suffit pour « trop pauvre » ; il en faut deux légers pour « à consolider ». */
  severity: 'major' | 'minor';
  /** Le constat, en une phrase. */
  message: string;
  /** Ce que le recruteur peut faire. */
  hint: string;
  /** La question à poser au client quand le constat en appelle une. */
  clientQuestion?: string;
};

export type RubricSolidity = {
  level: RubricSolidityLevel;
  issues: RubricSolidityIssue[];
};

export const RUBRIC_SOLIDITY_LABEL: Record<RubricSolidityLevel, string> = {
  solid: 'Barème solide',
  fragile: 'Barème à consolider',
  poor: 'Fiche trop pauvre',
};

const percent = (share: number): number => Math.round(share * 100);

function wordCount(text: string | null | undefined): number {
  return (text ?? '').trim().split(/\s+/).filter(Boolean).length;
}

/**
 * La solidité du barème d'une mission. `null` tant que la fiche n'a pas été analysée
 * (aucun point clé) : il n'y a rien à juger.
 */
export function assessRubricSolidity(input: {
  jobAnalysis: Partial<JobPostingAnalysis> | null | undefined;
  /** Le texte de la fiche, pour sa longueur ; ignoré s'il n'est pas fourni. */
  jobDescription?: string | null;
}): RubricSolidity | null {
  const keyPoints = input.jobAnalysis?.keyPoints ?? [];
  if (keyPoints.length === 0) return null;

  const issues: RubricSolidityIssue[] = [];
  const weighted = rubricWeights(keyPoints);

  if (weighted.length === 0) {
    issues.push({
      code: 'no_rubric',
      severity: 'major',
      message: 'Aucun critère pondéré : le score est estimé par le modèle, sans calcul.',
      hint: 'Relancez l’analyse de la fiche, ou donnez un niveau d’exigence et un poids aux critères.',
    });
  } else if (weighted.length < SOLIDITY_MIN_CRITERIA) {
    issues.push({
      code: 'few_criteria',
      severity: 'major',
      message: `Seulement ${weighted.length} critère${weighted.length > 1 ? 's' : ''} pondéré${weighted.length > 1 ? 's' : ''} : chaque verdict déplace fortement le score.`,
      hint: 'Demandez au client ce qu’il attend en priorité, puis complétez la fiche.',
      clientQuestion: 'Quelles compétences et quelles expériences attendez-vous en priorité sur ce poste ?',
    });
  }

  const words = wordCount(input.jobDescription);
  if (words > 0 && words < SOLIDITY_MIN_WORDS) {
    issues.push({
      code: 'short_posting',
      severity: 'major',
      message: `Fiche de ${words} mots : le barème repose sur très peu de texte.`,
      hint: 'Demandez une fiche plus détaillée avant de présenter des profils.',
      clientQuestion: 'Pouvez-vous détailler le contexte, les responsabilités et l’environnement technique du poste ?',
    });
  }

  if (!keyPoints.some((kp) => kp.requirementTier === 'hard_constraint')) {
    issues.push({
      code: 'no_gate',
      severity: 'minor',
      message: 'Aucun critère bloquant : rien dans le barème n’écarte un profil.',
      hint: 'Demandez au client ce qui est non négociable, ou passez un critère en « Bloquant ».',
      clientQuestion:
        'Quels critères sont non négociables pour cette mission (localisation, langue, habilitation, technologie) ?',
    });
  }

  if (!expertiseLevelKeyPoint(input.jobAnalysis)) {
    issues.push({
      code: 'level_unclear',
      severity: 'minor',
      message: 'Niveau attendu non précisé : aucun profil ne sera signalé comme trop junior.',
      hint: 'Demandez le niveau et le nombre d’années attendus, puis complétez la fiche.',
      clientQuestion:
        'Quel niveau attendez-vous (junior, confirmé, senior, expert) et combien d’années d’expérience au minimum ?',
    });
  }

  const heaviest = weighted.reduce<(typeof weighted)[number] | null>(
    (top, current) => (!top || current.weight > top.weight ? current : top),
    null,
  );
  if (heaviest && weighted.length > 1 && heaviest.weight >= SOLIDITY_MAX_SINGLE_WEIGHT) {
    issues.push({
      code: 'concentrated',
      severity: 'minor',
      message: `« ${heaviest.keyPoint.label} » pèse ${percent(heaviest.weight)} % du score à lui seul.`,
      hint: 'Vérifiez ce poids avec le client, ou répartissez-le en ajustant le barème.',
    });
  }

  const hardToProve = weighted
    .filter(({ keyPoint }) => keyPoint.aspect === 'soft_skills' || keyPoint.evidenceTypeExpected === 'transferable_proven')
    .reduce((sum, { weight }) => sum + weight, 0);
  if (hardToProve >= SOLIDITY_MAX_HARD_TO_PROVE_WEIGHT) {
    issues.push({
      code: 'hard_to_prove',
      severity: 'minor',
      message: `${percent(hardToProve)} % du score porte sur des critères qui se prouvent mal sur un CV (savoir-être, expérience transférable).`,
      hint: 'Ces critères se vérifient en entretien : baissez leur poids, ou attendez-vous à des scores bas.',
    });
  }

  const majors = issues.filter((issue) => issue.severity === 'major').length;
  const minors = issues.length - majors;
  return { level: majors > 0 ? 'poor' : minors >= 2 ? 'fragile' : 'solid', issues };
}

/**
 * Les questions à poser au client : celles que les constats appellent, puis celles que
 * l'analyse de la fiche a relevées (`openQuestions`). Les questions de calibrage du niveau
 * n'y sont pas : certaines s'adressent au candidat.
 */
export function clientQuestions(
  jobAnalysis: Partial<JobPostingAnalysis> | null | undefined,
  solidity?: RubricSolidity | null,
): string[] {
  const seen = new Set<string>();
  return [
    ...(solidity?.issues ?? []).flatMap((issue) => (issue.clientQuestion ? [issue.clientQuestion] : [])),
    ...(jobAnalysis?.openQuestions ?? []),
  ]
    .map((question) => question.trim())
    .filter((question) => {
      const key = question.toLowerCase();
      if (!question || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

/** Le message à copier pour le client ; `null` sans question. */
export function buildClientQuestionsMessage(input: {
  mission: { title?: string | null; company?: string | null };
  questions: ReadonlyArray<string>;
}): string | null {
  if (input.questions.length === 0) return null;
  const title = input.mission.title?.trim();
  const subject = title ? `sur la mission « ${title} »` : 'sur votre mission';
  const one = input.questions.length === 1;
  return [
    'Bonjour,',
    '',
    `Pour vous présenter des profils au plus juste ${subject}, j’ai besoin ${one ? 'd’une précision' : 'de quelques précisions'} :`,
    '',
    ...input.questions.map((question, index) => (one ? question : `${index + 1}. ${question}`)),
    '',
    'Merci d’avance pour votre retour.',
  ].join('\n');
}
