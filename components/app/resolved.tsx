import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Un contenu qui arrive monte en fondu à sa place (r34, gold « loading » de la
 * landing dans l'établi) : 220 ms, transform et opacité seulement, rien en
 * mouvement réduit. À poser sur l'élément qui se monte quand la donnée arrive.
 */
export const RISE = 'animate-in fade-in slide-in-from-bottom-1 duration-200 ease-out motion-reduce:animate-none';

/**
 * Enveloppe d'une section ou d'une ligne résolue pendant un flux : elle entre
 * en fondu montant si `live` (le travail de l'IA court), telle quelle sinon
 * (une page déjà remplie ne rejoue rien à l'ouverture).
 */
export function Resolved({
  live,
  className,
  children,
}: {
  live: boolean;
  className?: string;
  children: ReactNode;
}): React.JSX.Element {
  return <div className={cn(live && RISE, className)}>{children}</div>;
}
