'use client';

import { useRollingNumber } from '@/lib/hooks/useRollingNumber';
import { scoreConfidenceLabel, scoreToneText } from '@/lib/utils/score-tone';
import { cn } from '@/lib/utils';

/**
 * Un score de matching dans une liste (r33, la tuile « Score » de la landing
 * dans l'établi) : le chiffre en mono, coloré par `scoreTone()`, qui roule de
 * l'ancienne à la nouvelle valeur quand elle change après le montage (un score
 * qui arrive, une réanalyse) ; « — » tant qu'il n'y a pas de score ; sous le
 * chiffre, quand on la connaît et qu'on la demande, la fiabilité en un mot.
 * Même cellule partout : missions, liste des CV, tableau de bord.
 */
export function ScoreValue({
  score,
  confidence,
  size = 'sm',
  className,
}: {
  score: number | null | undefined;
  /** `matchScoreConfidence` de l'analyse ; affichée seulement si fournie. */
  confidence?: string | null;
  size?: 'xs' | 'sm';
  className?: string;
}): React.JSX.Element {
  const shown = useRollingNumber(score);
  const label = scoreConfidenceLabel(confidence);
  const text = size === 'xs' ? 'text-xs' : 'text-sm';

  if (shown == null) {
    return <span className={cn('font-mono tabular-nums text-muted-foreground', text, className)}>—</span>;
  }
  return (
    <span className={cn('inline-flex min-w-0 flex-col', className)}>
      <span className={cn('font-mono font-semibold tabular-nums', text, scoreToneText(shown))}>
        <span className="sr-only">Score </span>
        {shown}
        <span className="sr-only"> sur 100</span>
      </span>
      {label ? <span className="truncate text-xs text-muted-foreground">{label}</span> : null}
    </span>
  );
}
