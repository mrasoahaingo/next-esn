import { cn } from '@/lib/utils';

const NUMERIC = /^[\d.,]+$/;

/**
 * Une mesure et son unité (« 61 % », « 1,9 j », « 28 min 48 s », « 23 CV × 40 min ») :
 * les nombres en Geist Mono à chiffres alignés, les unités et les mots en sans.
 * L'espace du mono est trop large pour séparer un nombre de son unité ; ici
 * l'espace est celui du sans. Même règle que la taille d'un fichier dans la
 * zone de dépôt.
 */
export function Measure({
  text,
  unitClassName,
  className,
}: {
  /** La mesure déjà formatée, nombres et unités séparés par des espaces. */
  text: string;
  /** Classes des unités (une unité plus petite à côté d'un grand chiffre, par exemple). */
  unitClassName?: string;
  className?: string;
}): React.JSX.Element {
  const tokens = text.split(/\s+/).filter(Boolean);
  return (
    <span className={cn('whitespace-nowrap font-sans', className)}>
      {tokens.map((token, index) => (
        <span key={index}>
          {index > 0 ? ' ' : null}
          {NUMERIC.test(token) ? (
            <span className="font-mono tabular-nums">{token}</span>
          ) : (
            <span className={unitClassName}>{token}</span>
          )}
        </span>
      ))}
    </span>
  );
}
