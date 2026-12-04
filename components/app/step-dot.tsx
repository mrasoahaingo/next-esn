import { Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type StepDotState = 'todo' | 'now' | 'done' | 'failed';

const DOT: Record<StepDotState, string> = {
  todo: 'border-border bg-popover',
  now: 'border-primary bg-popover',
  done: 'border-success bg-success text-success-foreground',
  failed: 'border-destructive bg-destructive text-destructive-foreground',
};

export const STEP_DOT_WORD: Record<StepDotState, string> = {
  todo: 'à venir',
  now: 'en cours',
  done: 'faite',
  failed: 'en échec',
};

/**
 * Le point d'état d'une étape (r31, la piste d'état des CV ; r34, les onglets
 * du dossier) : à venir (vide), en cours (anneau `primary` et point), faite
 * (coche `success`), en échec (croix `destructive`). 14 px, pas de pulsation.
 */
export function StepDot({
  state,
  className,
  ...props
}: { state: StepDotState } & Omit<React.ComponentProps<'span'>, 'children'>): React.JSX.Element {
  return (
    <span
      className={cn('flex size-3.5 shrink-0 items-center justify-center rounded-full border', DOT[state], className)}
      {...props}
    >
      {state === 'done' ? <Check className="size-2.5" strokeWidth={3} aria-hidden /> : null}
      {state === 'failed' ? <X className="size-2.5" strokeWidth={3} aria-hidden /> : null}
      {state === 'now' ? <span className="size-1.5 rounded-full bg-primary" /> : null}
    </span>
  );
}
