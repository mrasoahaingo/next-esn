import type { ExtractedCV } from '@/lib/schema';

// ─── Intégrité du CV retravaillé (phase 15) ──────────────────────────────────
// Le CV retravaillé est le CV d'origine avec du gras, rien d'autre. Le prompt le
// demande ; ce module le vérifie et, à la génération, remet le texte d'origine là
// où le modèle s'en est écarté. Fonctions pures, utilisées côté serveur et à l'écran.

export interface TailoredCvDifference {
  /** Chemin du champ (« experiences[1].description[2] »). */
  path: string;
  /** Le même endroit, en clair (« Expérience 2, mission 3 »). */
  label: string;
}

export interface TailoredCvIntegrity {
  /** Passages mis en gras dans le CV retravaillé. */
  boldSegments: number;
  /** Champs dont le texte, hors gras, n'est pas celui du CV d'origine. */
  differences: TailoredCvDifference[];
}

const SKILL_CATEGORIES = ['technologies', 'softSkills', 'expertises', 'methodologies'] as const;
const SKILL_CATEGORY_LABEL: Record<(typeof SKILL_CATEGORIES)[number], string> = {
  technologies: 'Technologies',
  softSkills: 'Savoir-être',
  expertises: 'Expertises',
  methodologies: 'Méthodologies',
};
const PERSONAL_FIELDS = ['firstName', 'lastName', 'title', 'email', 'phone', 'location', 'availability'] as const;
const PERSONAL_FIELD_LABEL: Record<(typeof PERSONAL_FIELDS)[number], string> = {
  firstName: 'Prénom',
  lastName: 'Nom',
  title: 'Titre',
  email: 'E-mail',
  phone: 'Téléphone',
  location: 'Localisation',
  availability: 'Disponibilité',
};
const EXPERIENCE_FIELDS = ['role', 'company', 'location', 'startDate', 'endDate'] as const;
const EXPERIENCE_FIELD_LABEL: Record<(typeof EXPERIENCE_FIELDS)[number], string> = {
  role: 'intitulé',
  company: 'entreprise',
  location: 'lieu',
  startDate: 'date de début',
  endDate: 'date de fin',
};
const EDUCATION_FIELDS = ['degree', 'school', 'year'] as const;

/** Le texte sans son gras ni ses espaces superflus : ce qui doit être identique des deux côtés. */
export function comparableText(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
}

function countBold(value: unknown): number {
  if (typeof value !== 'string') return 0;
  return value.match(/\*\*[^*]+\*\*/g)?.length ?? 0;
}

type Report = (path: string, label: string) => void;

/** Garde `tailored` si son texte est celui de `source` au gras près ; sinon rend `source` et le signale. */
function keepText<T>(source: T, tailored: T, path: string, label: string, report: Report): T {
  if (comparableText(source) === comparableText(tailored)) return tailored ?? source;
  report(path, label);
  return source;
}

/** Deux listes de textes : champ par champ si elles ont la même longueur, la liste d'origine sinon. */
function keepTextList(
  source: ReadonlyArray<string> | undefined,
  tailored: ReadonlyArray<string> | undefined,
  path: string,
  label: string,
  itemLabel: (index: number) => string,
  report: Report,
): string[] | undefined {
  if (!source) {
    if (tailored && tailored.length > 0) report(path, label);
    return source;
  }
  if (!tailored || tailored.length !== source.length) {
    report(path, label);
    return [...source];
  }
  return source.map((item, index) => keepText(item, tailored[index], `${path}[${index}]`, itemLabel(index), report));
}

function walk(source: ExtractedCV, tailored: ExtractedCV, report: Report): ExtractedCV {
  const out: ExtractedCV = { ...tailored, language: source.language };

  const personalInfo = { ...tailored.personalInfo };
  for (const field of PERSONAL_FIELDS) {
    const kept = keepText(source.personalInfo?.[field], tailored.personalInfo?.[field], `personalInfo.${field}`, PERSONAL_FIELD_LABEL[field], report);
    if (kept === undefined) delete personalInfo[field];
    else personalInfo[field] = kept;
  }
  out.personalInfo = personalInfo;

  out.summary = keepText(source.summary, tailored.summary, 'summary', 'Résumé', report);

  const sourceExperiences = source.experiences ?? [];
  const tailoredExperiences = tailored.experiences ?? [];
  if (tailoredExperiences.length !== sourceExperiences.length) {
    report('experiences', 'Liste des expériences');
    out.experiences = sourceExperiences.map((exp) => ({ ...exp }));
  } else {
    out.experiences = sourceExperiences.map((exp, index) => {
      const current = tailoredExperiences[index];
      const n = index + 1;
      const next = { ...current };
      for (const field of EXPERIENCE_FIELDS) {
        const kept = keepText(exp[field], current[field], `experiences[${index}].${field}`, `Expérience ${n}, ${EXPERIENCE_FIELD_LABEL[field]}`, report);
        if (kept === undefined) delete next[field];
        else (next[field] as string) = kept;
      }
      next.isCurrent = exp.isCurrent;
      next.description =
        keepTextList(exp.description, current.description, `experiences[${index}].description`, `Expérience ${n}, missions`, (i) => `Expérience ${n}, mission ${i + 1}`, report) ?? [];
      const skills = keepTextList(exp.skills, current.skills, `experiences[${index}].skills`, `Expérience ${n}, technologies`, () => `Expérience ${n}, technologies`, report);
      if (skills === undefined) delete next.skills;
      else next.skills = skills;
      return next;
    });
  }

  const sourceEducation = source.education ?? [];
  const tailoredEducation = tailored.education ?? [];
  if (tailoredEducation.length !== sourceEducation.length) {
    report('education', 'Formation');
    out.education = sourceEducation.map((edu) => ({ ...edu }));
  } else {
    out.education = sourceEducation.map((edu, index) => {
      const next = { ...tailoredEducation[index] };
      for (const field of EDUCATION_FIELDS) {
        next[field] = keepText(edu[field], tailoredEducation[index][field], `education[${index}].${field}`, `Formation ${index + 1}`, report);
      }
      return next;
    });
  }

  const skills = { ...tailored.skills };
  for (const category of SKILL_CATEGORIES) {
    const sourceList = source.skills?.[category] ?? [];
    const tailoredList = tailored.skills?.[category] ?? [];
    const label = `Compétences, ${SKILL_CATEGORY_LABEL[category].toLowerCase()}`;
    if (tailoredList.length !== sourceList.length) {
      report(`skills.${category}`, label);
      skills[category] = sourceList.map((skill) => ({ ...skill }));
      continue;
    }
    skills[category] = sourceList.map((skill, index) => {
      const current = tailoredList[index];
      const path = `skills.${category}[${index}]`;
      const name = keepText(skill.name, current.name, `${path}.name`, label, report);
      // Masquer ou ajouter une compétence change le CV autant qu'en réécrire le nom.
      if (current.added !== skill.added || current.starred !== skill.starred || current.source !== skill.source) {
        report(`${path}.flags`, label);
      }
      return { ...skill, name };
    });
  }
  out.skills = skills;

  const strengths = keepTextList(source.strengths, tailored.strengths, 'strengths', 'Points forts', (i) => `Point fort ${i + 1}`, report);
  if (strengths === undefined) delete out.strengths;
  else out.strengths = strengths;

  return out;
}

function collect(source: ExtractedCV, tailored: ExtractedCV): { cv: ExtractedCV; differences: TailoredCvDifference[] } {
  const differences: TailoredCvDifference[] = [];
  const seen = new Set<string>();
  const cv = walk(source, tailored, (path, label) => {
    if (seen.has(path)) return;
    seen.add(path);
    differences.push({ path, label });
  });
  return { cv, differences };
}

/**
 * Rend un CV retravaillé conforme : tout champ dont le texte, hors gras, n'est pas
 * celui du CV d'origine reprend le texte d'origine (D-13). `restored` liste ces champs.
 * `personalInfo.yearsOfExperience` n'est pas comparé : c'est une valeur calculée.
 */
export function enforceTailoredCvIntegrity(
  source: ExtractedCV,
  tailored: ExtractedCV,
): { cv: ExtractedCV; restored: TailoredCvDifference[] } {
  const { cv, differences } = collect(source, tailored);
  return { cv, restored: differences };
}

/** Compte le gras et les écarts d'un CV retravaillé avec le CV d'origine, sans rien modifier. */
export function summarizeTailoredCvIntegrity(source: ExtractedCV, tailored: ExtractedCV): TailoredCvIntegrity {
  const { differences } = collect(source, tailored);
  let boldSegments = countBold(tailored.summary);
  for (const exp of tailored.experiences ?? []) {
    for (const line of exp.description ?? []) boldSegments += countBold(line);
    for (const tag of exp.skills ?? []) boldSegments += countBold(tag);
  }
  for (const category of SKILL_CATEGORIES) {
    for (const skill of tailored.skills?.[category] ?? []) boldSegments += countBold(skill?.name);
  }
  return { boldSegments, differences };
}
