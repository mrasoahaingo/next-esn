'use client';

import type { MouseEvent } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { getFrenchStepShortLabel } from '@/lib/workflow/workflow-step-labels';
import { cn } from '@/lib/utils';
import { cvTrack, type CvStepState } from './cv-status';

/**
 * Colonne d'état d'un CV (r31, « des scènes à l'établi ») : la tuile « Suivi »
 * et la fenêtre de suivi de la landing, reprises avec les jetons de l'établi.
 * Trois points pour trois étapes nommées (Extraction, Relecture, Prêt) : à
 * venir (vide), en cours (anneau azur et point), faite (coche verte), en échec
 * (croix rouge) ; à côté, le mot de l'étape, qui monte en fondu quand il
 * change (220 ms, transform et opacité, rien en mouvement réduit). Un échec
 * dit son étape et sa cause sur la ligne du dessous, et « Réessayer » est là,
 * sur la ligne. Pas de spinner muet, pas de pulsation.
 */
const DOT: Record<CvStepState, string> = {
  todo: 'border-border bg-background',
  now: 'border-primary bg-background',
  done: 'border-success bg-success text-background',
  failed: 'border-destructive bg-destructive text-background',
};

const LABEL: Record<string, string> = {
  ok: 'text-success',
  warn: 'text-warning',
  err: 'text-destructive',
  info: 'text-primary',
  neutral: 'text-muted-foreground',
};

export function CvStepTrack({
  status,
  error,
  onRetry,
  retryPending = false,
  compact = false,
  className,
}: {
  status: string;
  /** Cause du dernier échec, quand l'API la renvoie. */
  error?: { stepKey?: string; message?: string } | null;
  /** Relance l'extraction ; absent, pas de bouton (une ligne-lien, par exemple). */
  onRetry?: () => void;
  retryPending?: boolean;
  /** Sans la ligne d'indication ni la cause : les points et le mot seulement. */
  compact?: boolean;
  className?: string;
}): React.JSX.Element {
  const track = cvTrack(status);
  const failed = status === 'error';
  const now = track.steps.findIndex((s) => s.state === 'now' || s.state === 'failed');
  const stepIndex = now === -1 ? track.steps.length : now + 1;
  const cause = failed && error?.message ? error.message : null;
  const where = failed && error?.stepKey ? getFrenchStepShortLabel('cv', error.stepKey) : null;

  const retry = (e: MouseEvent<HTMLButtonElement>): void => {
    e.stopPropagation();
    e.preventDefault();
    onRetry?.();
  };

  return (
    <div className={cn('flex min-w-0 flex-col gap-1', className)}>
      <div className="flex items-center gap-2">
        <ol className="flex shrink-0 items-center gap-1" aria-hidden>
          {track.steps.map((s) => (
            <li
              key={s.key}
              title={`${s.label} : ${STATE_WORD[s.state]}`}
              className={cn('flex size-3.5 items-center justify-center rounded-full border', DOT[s.state])}
            >
              {s.state === 'done' ? <Check className="size-2.5" strokeWidth={3} /> : null}
              {s.state === 'failed' ? <X className="size-2.5" strokeWidth={3} /> : null}
              {s.state === 'now' ? <span className="size-1.5 rounded-full bg-primary" /> : null}
            </li>
          ))}
        </ol>
        <span
          key={track.label}
          className={cn(
            'truncate text-xs font-medium animate-in fade-in slide-in-from-bottom-1 duration-200 ease-out motion-reduce:animate-none',
            LABEL[track.tone],
          )}
        >
          {track.label}
        </span>
        <span className="sr-only">
          {`Étape ${stepIndex} sur ${track.steps.length}`}
        </span>
      </div>
      {!compact && (cause || where) ? (
        <p className="truncate text-xs text-muted-foreground" title={[where, cause].filter(Boolean).join(' : ')}>
          {where ? <span className="font-medium text-foreground">{where}</span> : null}
          {where && cause ? ' : ' : null}
          {cause}
        </p>
      ) : null}
      {!compact && !failed && track.hint ? <p className="truncate text-xs text-muted-foreground">{track.hint}</p> : null}
      {failed && onRetry ? (
        <Button type="button" variant="outline" size="xs" className="w-fit" disabled={retryPending} onClick={retry}>
          {retryPending ? <Spinner data-icon="inline-start" /> : <RotateCcw data-icon="inline-start" aria-hidden />}
          {retryPending ? 'Nouvelle tentative…' : 'Réessayer'}
        </Button>
      ) : null}
    </div>
  );
}

const STATE_WORD: Record<CvStepState, string> = {
  todo: 'à venir',
  now: 'en cours',
  done: 'faite',
  failed: 'en échec',
};
