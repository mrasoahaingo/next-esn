/**
 * Le corps d'un brouillon d'e-mail pendant le flux (r36, la visite 04 de la
 * landing dans l'établi, gold « ai-chat ») : le HTML partiel que le modèle
 * écrit, ramené à des paragraphes de mots, pour que chaque mot entre en fondu
 * à sa place et que les mots déjà là ne bougent plus. Fonction pure, testée.
 */

const BLOCK_END = /<\/(?:p|li|div|h[1-6]|blockquote)\s*>|<br\s*\/?>/gi;
const LIST_ITEM = /<li(?:\s[^>]*)?>/gi;
const TAG = /<[^>]*>?/g;
const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': '’',
  '&apos;': '’',
  '&nbsp;': ' ',
};

function decodeEntities(text: string): string {
  return text.replace(/&(?:amp|lt|gt|quot|#39|apos|nbsp);/g, (m) => ENTITIES[m] ?? m);
}

export type DraftParagraph = { words: string[]; bullet: boolean };

/** Paragraphes (et éléments de liste, `bullet`) du HTML partiel, chacun en mots. */
export function draftParagraphs(html: string | null | undefined): DraftParagraph[] {
  if (!html) return [];
  const marked = html.replace(LIST_ITEM, '\n\u0001').replace(BLOCK_END, '\n');
  const text = decodeEntities(marked.replace(TAG, ''));
  const out: DraftParagraph[] = [];
  for (const raw of text.split('\n')) {
    const bullet = raw.startsWith('\u0001');
    const line = (bullet ? raw.slice(1) : raw).trim();
    if (!line) continue;
    // Espaces ordinaires seulement : l'insécable (« 6 janvier », « ? ») reste dans son mot.
    out.push({ words: line.split(/[ \t\r\n]+/), bullet });
  }
  return out;
}

/** Le nombre de mots déjà écrits. */
export function draftWordCount(paragraphs: readonly DraftParagraph[]): number {
  return paragraphs.reduce((n, p) => n + p.words.length, 0);
}
