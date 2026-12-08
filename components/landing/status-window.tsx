'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronRight, FileText, Plus, Square } from 'lucide-react';
import { PanelHeader } from '@/components/app/panel';
import { InitialsAvatar } from '@/components/app/initials-avatar';
import { StatusBadge } from '@/components/app/status-badge';
import { ScoreValue } from '@/components/app/score-value';
import { Button } from '@/components/ui/button';
import { CvStepTrack } from '@/components/cvs/cv-step-track';
import { positioningStatus } from '@/components/cvs/cv-status';
import { scoreToneText } from '@/lib/utils/score-tone';
import { cn } from '@/lib/utils';
import { fr } from '@/components/site/fr';

/**
 * Fiabilité : la liste des CVs de l'app (`app/(app)/cvs/page.tsx`, panneau
 * « Candidats » de `components/cvs/cvs-table.tsx`, dans sa mise en page
 * compacte), faite de ses composants : `CvStepTrack` (trois `StepDot`
 * Extraction, Relecture, Prêt), `StatusBadge`, `ScoreValue`, `InitialsAvatar`,
 * `Button`. Un traitement en cours se signale et s'annule, un échec dit son
 * étape et sa cause avec « Réessayer » (qui fonctionne ici : nouvelle
 * tentative, extraction, puis relecture). Données fictives.
 */

type Retry = 'error' | 'retrying' | 'extracting' | 'reviewing';

/** Durées de la reprise simulée (ms) : la relance, puis l'extraction. */
const RETRY_MS = 1200;
const EXTRACT_MS = 2400;

const ROW_STATUS: Record<Retry, string> = {
  error: 'error',
  retrying: 'error',
  extracting: 'extracting',
  reviewing: 'reviewing',
};

function Summary({ count, best }: { count: number; best?: number }): React.JSX.Element {
  if (count === 0) return <span className="font-mono text-xs text-muted-foreground">—</span>;
  return (
    <span className="font-mono text-xs tabular-nums text-muted-foreground">
      <span className="text-foreground">{count}</span>
      {best != null ? (
        <>
          {' '}· meilleur <span className={cn('font-semibold', scoreToneText(best))}>{best}</span>
        </>
      ) : null}
    </span>
  );
}

function Row({
  name,
  title,
  children,
  meta,
  aside,
  sub,
  className,
}: {
  name: string;
  title: string;
  children: React.ReactNode;
  meta: React.ReactNode;
  aside?: React.ReactNode;
  sub?: React.ReactNode;
  className?: string;
}): React.JSX.Element {
  return (
    <li className={cn('px-4 py-3', className)}>
      <div className="flex items-start gap-3">
        <InitialsAvatar name={name} className="mt-0.5" />
        <div className="min-w-0 flex-1">
          <p className="block leading-5 font-medium text-foreground">
            {name}
            <span className="block truncate text-xs font-normal text-muted-foreground">{title}</span>
          </p>
          <div className="mt-1">{children}</div>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span className="flex items-center gap-2 font-mono text-xs tabular-nums text-muted-foreground">{meta}</span>
            {aside ? <span className="flex items-center gap-0.5">{aside}</span> : null}
          </div>
        </div>
      </div>
      {sub}
    </li>
  );
}

export function StatusWindow(): React.JSX.Element {
  const [retry, setRetry] = useState<Retry>('error');
  const [expanded, setExpanded] = useState(true);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const bag = timers.current;
    return () => bag.forEach((id) => window.clearTimeout(id));
  }, []);

  const onRetry = (): void => {
    if (retry !== 'error') return;
    setRetry('retrying');
    timers.current.push(
      window.setTimeout(() => setRetry('extracting'), RETRY_MS),
      window.setTimeout(() => setRetry('reviewing'), RETRY_MS + EXTRACT_MS),
    );
  };

  const analyzing = positioningStatus('analyzing');

  return (
    <div className="eg-glass eg-glass--blur eg-win eg-board eg-appui" role="group" aria-label="Exemple : la liste des CVs">
      <PanelHeader icon={FileText} title="Candidats" count={4} />
      <ul className="divide-y divide-border">
        <Row
          name="Thomas Leroy"
          title="DevOps Kubernetes"
          meta={
            <>
              <Summary count={1} />
              <span aria-hidden>·</span>
              <span>il y a 2 min</span>
            </>
          }
          aside={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-expanded={expanded}
              aria-label={`${expanded ? 'Replier' : 'Déplier'} les positionnements de Thomas Leroy`}
              className="text-muted-foreground"
              onClick={() => setExpanded((v) => !v)}
            >
              <ChevronRight
                className={cn(
                  'size-4 transition-transform duration-[120ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none',
                  expanded && 'rotate-90',
                )}
              />
            </Button>
          }
          sub={
            expanded ? <ul className="mt-2 ml-11 divide-y divide-border border-t border-border">
              <li className="flex items-center gap-2 py-2">
                <span className="flex min-h-9 min-w-0 flex-1 items-center gap-2 text-foreground">
                  <ScoreValue score={null} className="w-7 shrink-0" />
                  <span className="truncate text-sm">{fr('DevOps Kubernetes, Énergéticien')}</span>
                </span>
                <StatusBadge tone={analyzing.tone} pulse={analyzing.pulse}>
                  {analyzing.label}
                </StatusBadge>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Annuler ${analyzing.label.toLowerCase()}`}
                  title={`Annuler ${analyzing.label.toLowerCase()}`}
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <Square className="size-3.5" />
                </Button>
              </li>
              <li className="py-2">
                <span className="inline-flex min-h-9 items-center gap-1.5 text-xs text-muted-foreground">
                  <Plus className="size-3.5" aria-hidden />
                  Nouveau positionnement
                </span>
              </li>
            </ul> : null
          }
        >
          <CvStepTrack status="ready" />
        </Row>

        <Row
          name="Sarah Cohen"
          title="Développeuse React"
          meta={
            <>
              <Summary count={0} />
              <span aria-hidden>·</span>
              <span>{retry === 'reviewing' ? 'à l’instant' : 'il y a 8 min'}</span>
            </>
          }
        >
          <div aria-live="polite">
            <CvStepTrack
              status={ROW_STATUS[retry]}
              error={{ stepKey: 'experiences', message: fr('Délai dépassé. Le CV d’origine est intact.') }}
              onRetry={onRetry}
              retryPending={retry === 'retrying'}
            />
          </div>
        </Row>

        <Row
          name="Camille Durand"
          title="Tech lead Java"
          meta={
            <>
              <Summary count={0} />
              <span aria-hidden>·</span>
              <span>il y a 1 h</span>
            </>
          }
        >
          <CvStepTrack status="reviewing" />
        </Row>

        <Row
          name="Léa Fontaine"
          title="QA automatisation"
          meta={
            <>
              <Summary count={2} best={77} />
              <span aria-hidden>·</span>
              <span>hier</span>
            </>
          }
        >
          <CvStepTrack status="ready" />
        </Row>
      </ul>
    </div>
  );
}
