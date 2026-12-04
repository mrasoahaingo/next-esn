/**
 * Un point de l'analyse (r32, « des scènes à l'établi ») : la citation du CV
 * qui le fonde, ou rien. L'IA renvoie la chaîne `NO_EVIDENCE` (ou vide) quand
 * elle n'a pas de preuve : on n'affiche jamais ce jeton. Fonctions pures,
 * testées dans `skill-point.test.ts`.
 */

const NO_EVIDENCE = /^\s*(no[_\s-]?evidence)?\s*$/i;

/** La citation nettoyée (sans guillemets d'entrée ni de sortie), ou `null` sans preuve. */
export function evidenceOf(quote: string | null | undefined): string | null {
  if (!quote || NO_EVIDENCE.test(quote)) return null;
  const trimmed = quote.trim().replace(/^[«"“]\s*/, '').replace(/\s*[»"”]$/, '').trim();
  return trimmed || null;
}

/** Le nom de fichier d'une URL de CV (« CV_Camille_Durand.pdf »), ou `null`. */
export function cvFileNameOf(url: string | null | undefined): string | null {
  if (!url) return null;
  const name = url.split('?')[0].split('/').pop() ?? '';
  const cleaned = name.replace(/^\d+_/, '').trim();
  return cleaned || null;
}
