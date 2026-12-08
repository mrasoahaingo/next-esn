import { z } from 'zod';

// ─── Réécriture d'un texte du CV extrait (bouton spark de la relecture) ──────

export const CV_TEXT_REWRITE_MODES = ['correct', 'rephrase'] as const;
export type CvTextRewriteMode = (typeof CV_TEXT_REWRITE_MODES)[number];

export const CV_TEXT_REWRITE_KINDS = ['title', 'summary', 'role', 'mission', 'degree'] as const;
export type CvTextRewriteKind = (typeof CV_TEXT_REWRITE_KINDS)[number];

/** Plafond d'entrée : un résumé ou une mission tient largement dedans. */
export const CV_TEXT_REWRITE_MAX_CHARS = 8000;

export const cvTextRewriteRequestSchema = z.object({
  mode: z.enum(CV_TEXT_REWRITE_MODES),
  kind: z.enum(CV_TEXT_REWRITE_KINDS),
  text: z
    .string()
    .max(CV_TEXT_REWRITE_MAX_CHARS)
    .refine((t) => t.trim().length > 0, { message: 'Texte vide' }),
});

export type CvTextRewriteRequest = z.infer<typeof cvTextRewriteRequestSchema>;

/**
 * Prompt système par défaut de la tâche `cv.text.rewrite`. Une ligne `llm_tasks` (migration
 * 20261208114908) ou un override org le remplacent ; garder les deux textes alignés.
 */
export const CV_TEXT_REWRITE_DEFAULT_SYSTEM_PROMPT = `Tu retravailles un extrait du CV d'un consultant, pour une ESN qui va le présenter à un client.
Tu reçois une consigne (corriger ou reformuler), la nature du champ et le texte entre <<< et >>>.

Règles :
- Écris dans la langue du texte d'origine.
- N'invente rien : aucun fait, chiffre, technologie, client, outil ou date qui ne figure pas dans le texte.
- Garde à l'identique les noms propres, les noms de technologies, les sigles et les chiffres (corrige seulement leur graphie quand elle est manifestement fautive, ex. « Javascrip » → « JavaScript »).
- Respecte le format demandé : Markdown seulement si la consigne l'indique, sinon texte brut.
- Renvoie uniquement le texte final dans le champ text, sans guillemets, sans les délimiteurs <<< >>>, sans commentaire.`;

/** Sortie structurée attendue du modèle. */
export const cvTextRewriteOutputSchema = z.object({
  text: z.string().describe('Le texte final, sans guillemets ni commentaire.'),
});

const MODE_INSTRUCTIONS: Record<CvTextRewriteMode, string> = {
  correct:
    'Corrige uniquement l’orthographe, la grammaire, la conjugaison, les accents et la ponctuation. ' +
    'Ne change ni le sens, ni le ton, ni la structure, ni la longueur. Si le texte est déjà correct, renvoie-le tel quel.',
  rephrase:
    'Reformule pour un CV professionnel : plus clair, plus concis, ton factuel. ' +
    'Garde toutes les informations du texte et n’en ajoute aucune. Longueur comparable ou plus courte.',
};

const KIND_HINTS: Record<CvTextRewriteKind, { label: string; markdown: boolean }> = {
  title: { label: 'Titre du consultant (une ligne courte, sans point final).', markdown: false },
  summary: {
    label:
      'Résumé professionnel en Markdown. Conserve le Markdown, en particulier les mises en gras **…** sur les compétences et réalisations clés.',
    markdown: true,
  },
  role: { label: 'Intitulé du poste occupé dans une expérience (une ligne courte, sans point final).', markdown: false },
  mission: {
    label: 'Une mission ou réalisation d’une expérience (une à deux phrases, idéalement ouvertes par un verbe d’action).',
    markdown: false,
  },
  degree: { label: 'Intitulé d’un diplôme ou d’une formation (une ligne courte, sans point final).', markdown: false },
};

/** Message utilisateur : consigne, nature du champ, puis le texte délimité. */
export function buildCvTextRewriteUserContent(request: CvTextRewriteRequest): string {
  const hint = KIND_HINTS[request.kind];
  return [
    `Consigne : ${MODE_INSTRUCTIONS[request.mode]}`,
    `Champ : ${hint.label}`,
    hint.markdown ? 'Format : Markdown.' : 'Format : texte brut, sans Markdown.',
    'Texte :',
    '<<<',
    request.text,
    '>>>',
  ].join('\n');
}

const WRAPPING_QUOTES: [string, string][] = [
  ['"', '"'],
  ['«', '»'],
  ['“', '”'],
  ['<<<', '>>>'],
];

/** Nettoie la sortie : espaces de bord, délimiteurs ou guillemets recopiés autour du texte. */
export function cleanCvTextRewriteOutput(raw: string): string {
  let text = raw.trim();
  for (const [open, close] of WRAPPING_QUOTES) {
    if (text.length > open.length + close.length && text.startsWith(open) && text.endsWith(close)) {
      text = text.slice(open.length, text.length - close.length).trim();
    }
  }
  return text;
}
