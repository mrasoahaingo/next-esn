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

// ─── État et nature de la preuve (phase 15) ──────────────────────────────────

type EvidenceStatus = 'verified' | 'repaired' | 'rejected' | 'none';
type EvidenceKind = 'practised' | 'mentioned' | 'training' | 'recruiter';

/** « 5 ans 10 mois », « 8 mois », « 2 ans » ; `null` sans durée. */
export function formatEvidenceDuration(months: number | null | undefined): string | null {
  if (typeof months !== 'number' || !Number.isFinite(months) || months <= 0) return null;
  const years = Math.floor(months / 12);
  const rest = Math.round(months % 12);
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} an${years > 1 ? 's' : ''}`);
  if (rest > 0) parts.push(`${rest} mois`);
  return parts.join(' ') || null;
}

/**
 * Ce que vaut la preuve, en clair : « Pratiqué, 5 ans 10 mois », « Mentionné, sans expérience
 * qui le montre », « Formation », « Confirmé par le recruteur ». `null` quand l'analyse n'a pas
 * cette information (analyses antérieures à la phase 15) ou qu'aucune citation n'est retrouvée.
 */
export function evidenceKindLabel(kind: string | null | undefined, months?: number | null): string | null {
  switch (kind as EvidenceKind) {
    case 'practised': {
      const duration = formatEvidenceDuration(months);
      return duration ? `Pratiqué, ${duration}` : 'Pratiqué';
    }
    case 'mentioned':
      return 'Mentionné, sans expérience qui le montre';
    case 'training':
      return 'Formation';
    case 'recruiter':
      return 'Confirmé par le recruteur';
    default:
      return null;
  }
}

/** Le libellé de la ligne de citation selon ce que le code a retrouvé dans le CV. */
export function evidenceLineLabel(status: string | null | undefined, hasEvidence: boolean): string {
  if (hasEvidence) {
    return (status as EvidenceStatus) === 'repaired' ? 'Citation du CV, rétablie' : 'Citation du CV';
  }
  return (status as EvidenceStatus) === 'rejected' ? 'Citation introuvable dans le CV' : 'Aucune citation dans le CV';
}
