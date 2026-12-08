import type {
  ExtractedCV,
  JobPostingAnalysis,
  PositioningEvidenceKind,
  PositioningEvidenceStatus,
  PositioningSkillMatch,
} from '@/lib/schema';
import { experienceDurationMonths } from '@/lib/utils/cv-experience-time';

// ─── Preuves d'un positionnement (phase 15) ──────────────────────────────────
// Le modèle cite le CV ; le code vérifie que la citation s'y trouve vraiment, dit
// où (une expérience, une simple mention, la formation, une réponse du recruteur)
// et rejette ce qu'il ne retrouve pas. Fonctions pures : ni modèle, ni base.

/** Part des mots d'une citation qu'un passage doit contenir pour la remplacer (D-03). */
export const EVIDENCE_REPAIR_MIN_OVERLAP = 0.8;
/** En dessous de ce nombre de mots porteurs de sens, une citation introuvable n'est pas réparée. */
export const EVIDENCE_REPAIR_MIN_TOKENS = 3;

/** À preuve égale, on retient l'endroit qui prouve le plus. */
const KIND_PRIORITY: Record<PositioningEvidenceKind, number> = {
  practised: 3,
  recruiter: 2,
  training: 1,
  mentioned: 0,
};

const STOPWORDS = new Set([
  'a', 'au', 'aux', 'avec', 'd', 'dans', 'de', 'des', 'du', 'en', 'et', 'l', 'la', 'le', 'les', 'ou', 'par',
  'pour', 'sur', 'un', 'une', 'an', 'and', 'at', 'for', 'in', 'of', 'on', 'or', 'the', 'to', 'with',
]);

const NO_EVIDENCE = /^\s*(no[_\s-]?evidence)?\s*$/i;

export interface EvidencePassage {
  /** Le texte tel qu'il est dans le CV (ou la réponse du recruteur). */
  text: string;
  /** Mots normalisés, dans l'ordre. */
  tokens: string[];
  kind: PositioningEvidenceKind;
  /** D'où vient le passage, en clair. */
  origin: string;
  /** Durée de l'expérience qui porte le passage, en mois. */
  months?: number;
  /** Passage reconstitué (toutes les lignes d'une expérience) : sert à retrouver, pas à remplacer. */
  joined?: boolean;
}

export interface EvidenceVerification {
  status: PositioningEvidenceStatus;
  /** Citation à enregistrer : celle du modèle si elle est retrouvée, le passage réel si elle est réparée. */
  quote?: string;
  kind?: PositioningEvidenceKind;
  origin?: string;
  months?: number;
}

/**
 * Mots comparables : minuscules, sans accents ni markdown ; `+`, `#` et `.` gardés
 * dans un mot (« c++ », « c# », « node.js ») mais pas en bord de mot.
 */
export function tokenizeEvidenceText(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9+#.]+/g, ' ')
    .split(' ')
    .map((token) => token.replace(/^\.+|\.+$/g, ''))
    .filter((token) => token.length > 0);
}

function passage(
  text: string | undefined | null,
  kind: PositioningEvidenceKind,
  origin: string,
  extra: Pick<EvidencePassage, 'months' | 'joined'> = {},
): EvidencePassage[] {
  if (typeof text !== 'string') return [];
  const tokens = tokenizeEvidenceText(text);
  if (tokens.length === 0) return [];
  return [{ text: text.trim(), tokens, kind, origin, ...extra }];
}

/**
 * Tout ce qui peut servir de preuve : le texte écrit dans le CV et les réponses du
 * recruteur. Les compétences « déduites » par l'extraction (`source: 'inferred'`)
 * n'y figurent pas : elles ne sont pas écrites dans le CV (D-04).
 */
export function buildEvidenceCorpus(
  cv: ExtractedCV,
  options: { referenceDate: Date; recruiterTexts?: ReadonlyArray<string> },
): EvidencePassage[] {
  const corpus: EvidencePassage[] = [];

  for (const exp of cv.experiences ?? []) {
    const origin = [exp.company, exp.role].map((part) => part?.trim()).filter(Boolean).join(', ') || 'Expérience';
    const months = experienceDurationMonths(exp, options.referenceDate);
    const lines = (exp.description ?? []).filter((line) => typeof line === 'string');
    for (const line of lines) corpus.push(...passage(line, 'practised', origin, { months }));
    corpus.push(...passage(exp.role, 'practised', origin, { months }));
    corpus.push(...passage(exp.company, 'practised', origin, { months }));
    for (const tag of exp.skills ?? []) corpus.push(...passage(tag, 'practised', origin, { months }));
    // L'en-tête de l'expérience (intitulé, entreprise, lieu, dates) : le modèle le cite souvent d'un bloc.
    const header = [exp.role, exp.company, exp.location, exp.startDate, exp.endDate]
      .map((part) => part?.trim())
      .filter(Boolean)
      .join(', ');
    corpus.push(...passage(header, 'practised', origin, { months }));
    if (lines.length > 1) {
      corpus.push(...passage(lines.join(' '), 'practised', origin, { months, joined: true }));
    }
  }

  for (const edu of cv.education ?? []) {
    corpus.push(...passage(edu.degree, 'training', 'Formation'));
    corpus.push(...passage(edu.school, 'training', 'Formation'));
    corpus.push(...passage([edu.degree, edu.school, edu.year].filter(Boolean).join(', '), 'training', 'Formation', { joined: true }));
  }

  for (const list of Object.values(cv.skills ?? {})) {
    for (const skill of list ?? []) {
      if (skill?.source === 'inferred') continue;
      corpus.push(...passage(skill?.name, 'mentioned', 'Liste de compétences'));
    }
  }

  corpus.push(...passage(cv.summary, 'mentioned', 'Résumé du CV'));
  for (const strength of cv.strengths ?? []) corpus.push(...passage(strength, 'mentioned', 'Points forts'));
  corpus.push(...passage(cv.personalInfo?.title, 'mentioned', 'Titre du CV'));
  corpus.push(...passage(cv.personalInfo?.location, 'mentioned', 'En-tête du CV'));
  corpus.push(...passage(cv.personalInfo?.availability, 'mentioned', 'En-tête du CV'));

  for (const text of options.recruiterTexts ?? []) {
    for (const line of text.split(/\n+/)) corpus.push(...passage(line, 'recruiter', 'Réponse du recruteur'));
  }

  return corpus;
}

/** Vrai si `needle` apparaît dans `haystack` comme suite de mots entiers (« java » ne trouve pas « javascript »). */
function containsTokenSequence(haystack: ReadonlyArray<string>, needle: ReadonlyArray<string>): boolean {
  if (needle.length === 0 || needle.length > haystack.length) return false;
  outer: for (let i = 0; i <= haystack.length - needle.length; i++) {
    for (let j = 0; j < needle.length; j++) {
      if (haystack[i + j] !== needle[j]) continue outer;
    }
    return true;
  }
  return false;
}

function better(a: EvidencePassage, b: EvidencePassage | undefined): boolean {
  if (!b) return true;
  if (KIND_PRIORITY[a.kind] !== KIND_PRIORITY[b.kind]) return KIND_PRIORITY[a.kind] > KIND_PRIORITY[b.kind];
  return (a.months ?? 0) > (b.months ?? 0);
}

function found(status: 'verified' | 'repaired', quote: string, source: EvidencePassage): EvidenceVerification {
  return {
    status,
    quote,
    kind: source.kind,
    origin: source.origin,
    ...(source.months !== undefined ? { months: source.months } : {}),
  };
}

/** `"skills": ["OpenAI", "Mistral"]` → ['OpenAI', 'Mistral'] ; `null` si la citation n'a pas la forme d'un extrait JSON. */
function jsonQuoteValues(quote: string): string[] | null {
  if (!/"[A-Za-z_][A-Za-z0-9_]*"\s*:/.test(quote)) return null;
  // Les chaînes sont lues dans l'ordre ; celles que suit un « : » sont des clés, pas du texte du CV.
  return [...quote.matchAll(/"([^"]*)"(\s*:)?/g)]
    .filter((match) => match[2] === undefined)
    .map((match) => match[1].trim())
    .filter(Boolean);
}

/**
 * Vérifie une citation (D-03, D-16). Le modèle lit le CV en JSON et recopie parfois la
 * syntaxe avec le texte (`"skills": ["OpenAI"]`) : seules les valeurs sont alors vérifiées,
 * une par une, et la citation enregistrée ne garde que celles qui sont dans le CV.
 */
export function verifyEvidenceQuote(
  quote: string | undefined | null,
  corpus: ReadonlyArray<EvidencePassage>,
): EvidenceVerification {
  if (typeof quote !== 'string' || NO_EVIDENCE.test(quote)) return { status: 'none' };
  const values = jsonQuoteValues(quote);
  if (!values) return verifyPlainQuote(quote, corpus);

  const foundValues = values
    .map((value) => ({ value, check: verifyPlainQuote(value, corpus) }))
    .filter((entry) => entry.check.status === 'verified');
  if (foundValues.length === 0) return { status: 'rejected' };
  // La preuve vaut ce que vaut sa valeur la plus faible (une mention ne devient pas une pratique).
  const weakest = foundValues.reduce((a, b) =>
    KIND_PRIORITY[b.check.kind ?? 'mentioned'] < KIND_PRIORITY[a.check.kind ?? 'mentioned'] ? b : a,
  );
  // Une seule valeur : on garde sa forme vérifiée (la ligne entière si ce n'était qu'un mot).
  const kept =
    foundValues.length === 1
      ? (foundValues[0].check.quote ?? foundValues[0].value)
      : foundValues.map((entry) => entry.value).join(', ');
  return { ...weakest.check, quote: kept };
}

/**
 * Vérifie une citation en texte : retrouvée telle quelle (aux accents, à la casse et à la
 * ponctuation près, les « … » du modèle coupant la citation en morceaux), sinon remplacée
 * par le passage réel qui contient au moins 80 % de ses mots, sinon rejetée.
 */
function verifyPlainQuote(
  quote: string | undefined | null,
  corpus: ReadonlyArray<EvidencePassage>,
): EvidenceVerification {
  if (typeof quote !== 'string' || NO_EVIDENCE.test(quote)) return { status: 'none' };
  const trimmed = quote.trim().replace(/^[«"“\s]+|[»"”\s]+$/g, '');

  const fragments = trimmed
    .split(/…|\.{3,}|\[\.\.\.\]/)
    .map((fragment) => tokenizeEvidenceText(fragment))
    .filter((tokens) => tokens.length > 0);
  if (fragments.length === 0) return { status: 'none' };

  let exact: EvidencePassage | undefined;
  for (const candidate of corpus) {
    if (!fragments.every((fragment) => containsTokenSequence(candidate.tokens, fragment))) continue;
    if (better(candidate, exact)) exact = candidate;
  }
  if (exact) {
    // Un mot seul (« PostgreSQL ») trouvé dans une ligne du CV : la ligne entière se lit mieux que le mot.
    const isBareWord = fragments.flat().length <= 2 && !exact.joined && exact.tokens.length > 3;
    return found('verified', isBareWord ? exact.text : trimmed, exact);
  }

  const wanted = new Set(fragments.flat().filter((token) => !STOPWORDS.has(token)));
  if (wanted.size < EVIDENCE_REPAIR_MIN_TOKENS) return { status: 'rejected' };

  let closest: EvidencePassage | undefined;
  let closestOverlap = 0;
  for (const candidate of corpus) {
    if (candidate.joined) continue;
    const present = new Set(candidate.tokens);
    let hits = 0;
    for (const token of wanted) if (present.has(token)) hits += 1;
    const overlap = hits / wanted.size;
    if (overlap < EVIDENCE_REPAIR_MIN_OVERLAP) continue;
    if (overlap > closestOverlap || (overlap === closestOverlap && better(candidate, closest))) {
      closest = candidate;
      closestOverlap = overlap;
    }
  }
  if (closest) return found('repaired', closest.text, closest);

  return { status: 'rejected' };
}

type KeyPoint = JobPostingAnalysis['keyPoints'][number];

const squash = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * Le passage d'expérience qui nomme une technologie (clé canonique du barème : « nodejs »,
 * « spring-boot »), quelle que soit sa graphie dans le CV (« Node.js », « Spring Boot »).
 * Une ligne de mission est préférée à une simple étiquette, puis l'expérience la plus longue.
 */
export function findPractisedPassage(
  canonicalSkillKey: string,
  corpus: ReadonlyArray<EvidencePassage>,
): EvidencePassage | undefined {
  const target = squash(canonicalSkillKey);
  if (target.length < 2) return undefined;
  let best: EvidencePassage | undefined;
  for (const candidate of corpus) {
    if (candidate.kind !== 'practised' || candidate.joined) continue;
    const parts = candidate.tokens.map(squash);
    let named = false;
    for (let i = 0; i < parts.length && !named; i++) {
      let window = '';
      for (let j = i; j < parts.length && j < i + 3; j++) {
        window += parts[j];
        if (window === target) {
          named = true;
          break;
        }
        if (window.length >= target.length) break;
      }
    }
    if (!named) continue;
    const isLine = (p: EvidencePassage): number => (p.tokens.length > 3 ? 1 : 0);
    if (!best || isLine(candidate) > isLine(best) || (isLine(candidate) === isLine(best) && (candidate.months ?? 0) > (best.months ?? 0))) {
      best = candidate;
    }
  }
  return best;
}

/**
 * Annote chaque entrée de la branche « compétences » : état de sa citation, nature et
 * origine de la preuve. Une citation introuvable est retirée (`NO_EVIDENCE`) : elle ne
 * doit plus s'afficher comme une citation du CV. Avec le barème (`keyPoints`), une
 * technologie seulement mentionnée là où le modèle l'a citée est rattachée à l'expérience
 * qui la nomme.
 */
export function annotateSkillMatchesEvidence(
  skillMatches: ReadonlyArray<PositioningSkillMatch>,
  corpus: ReadonlyArray<EvidencePassage>,
  keyPoints: ReadonlyArray<KeyPoint> = [],
): PositioningSkillMatch[] {
  const keyPointById = new Map(keyPoints.map((kp) => [kp.id.trim().toLowerCase(), kp]));
  return skillMatches.map((match) => {
    let check = verifyEvidenceQuote(match.evidenceQuote, corpus);
    // Le modèle a cité le résumé ou la liste de compétences, ou sa citation est introuvable, ou il
    // juge le critère rempli sans citer : si la technologie du critère est nommée dans une
    // expérience, c'est ce passage-là qui fait preuve (D-17, D-20).
    const weakProof =
      (check.status === 'verified' || check.status === 'repaired') && (check.kind === 'mentioned' || check.kind === 'training');
    const noProof = (check.status === 'rejected' || check.status === 'none') && match.relevance !== 'missing';
    if (weakProof || noProof) {
      const keyPoint = keyPointById.get(match.keyPointId?.trim().toLowerCase() ?? '');
      const practised =
        keyPoint?.aspect === 'technical' && keyPoint.canonicalSkillKey
          ? findPractisedPassage(keyPoint.canonicalSkillKey, corpus)
          : undefined;
      if (practised) {
        check = {
          status: 'repaired',
          quote: practised.text,
          kind: 'practised',
          origin: practised.origin,
          ...(practised.months !== undefined ? { months: practised.months } : {}),
        };
      }
    }
    const base: PositioningSkillMatch = { ...match, evidenceStatus: check.status };
    delete base.evidenceKind;
    delete base.evidenceOrigin;
    delete base.evidenceMonths;
    if (check.status === 'verified' || check.status === 'repaired') {
      return {
        ...base,
        evidenceQuote: check.quote,
        evidenceKind: check.kind,
        evidenceOrigin: check.origin,
        ...(check.months !== undefined ? { evidenceMonths: check.months } : {}),
      };
    }
    return { ...base, evidenceQuote: 'NO_EVIDENCE' };
  });
}
