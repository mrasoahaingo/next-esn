'use client';

import { useMemo } from 'react';
import dynamic from 'next/dynamic';
import { BarChart3 } from 'lucide-react';
import type { PositioningAnalysis } from '@/lib/schema';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Panel, PanelBody, PanelFooter, PanelHeader } from '@/components/app/panel';
import {
  buildCategoryDots,
  buildExperienceBars,
  buildExperienceTimeline,
  groupSkillsByCategory,
  selectRadarGroups,
  type CategoryCoverage,
  type CategoryDots,
  type SkillRelevance,
} from './matching-readout';

interface MatchingReadoutProps {
  analysis: Partial<PositioningAnalysis> | null;
  isAnalyzing: boolean;
}

/** Une couleur par statut (DESIGN.md § Couleurs → « les trois statuts quand ils signifient quelque chose »). */
const DOT_CLASS: Record<SkillRelevance, string> = {
  strong: 'bg-success',
  partial: 'bg-warning',
  missing: 'bg-destructive',
};

const LABEL: Record<SkillRelevance, string> = {
  strong: 'Fort',
  partial: 'Partiel',
  missing: 'Manquant',
};

const SEGMENTS: ReadonlyArray<{ key: SkillRelevance; label: string; className: string }> = [
  { key: 'strong', label: LABEL.strong, className: DOT_CLASS.strong },
  { key: 'partial', label: LABEL.partial, className: DOT_CLASS.partial },
  { key: 'missing', label: LABEL.missing, className: DOT_CLASS.missing },
];

function ChartsSkeleton(): React.JSX.Element {
  return (
    <div className="flex flex-col gap-3" aria-busy="true">
      <Skeleton className="h-3.5 w-1/3 animate-none" />
      <Skeleton className="h-[190px] w-full animate-none rounded-lg" />
    </div>
  );
}

/** recharts est lourd et `page.tsx` importe ce panneau statiquement : le découpage se fait ici. */
const MatchingCharts = dynamic(() => import('./MatchingCharts').then((m) => m.MatchingCharts), {
  loading: () => <ChartsSkeleton />,
});

function describeRow(row: CategoryCoverage): string {
  return `${row.category} : ${row.strong} fort${row.strong > 1 ? 's' : ''}, ${row.partial} partiel${
    row.partial > 1 ? 's' : ''
  }, ${row.missing} manquant${row.missing > 1 ? 's' : ''} sur ${row.total}`;
}

function SubHeading({ children, count }: { children: React.ReactNode; count: number }): React.JSX.Element {
  return (
    <div className="flex items-center gap-2">
      <h3 className="text-xs font-semibold text-foreground">{children}</h3>
      <span className="font-mono text-xs tabular-nums text-muted-foreground">{count}</span>
    </div>
  );
}

/** Une catégorie : son nom, sa couverture, puis une pastille par compétence colorée par statut. */
function CategoryDotsRow({ row }: { row: CategoryDots }): React.JSX.Element {
  return (
    <li className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 truncate text-sm text-foreground">{row.category}</span>
        <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
          {row.coveragePercent} %
        </span>
      </div>
      <div role="img" aria-label={describeRow(row)} className="flex flex-wrap gap-1">
        {row.dots.map((dot, index) => (
          <Tooltip key={`${dot.skill}-${index}`}>
            <TooltipTrigger
              render={
                <span
                  className={cn('block h-3 w-3 rounded-sm', DOT_CLASS[dot.relevance])}
                  aria-label={`${dot.skill} : ${LABEL[dot.relevance]}`}
                />
              }
            />
            <TooltipContent>{dot.skill}</TooltipContent>
          </Tooltip>
        ))}
      </div>
    </li>
  );
}

/**
 * Panneau de droite de l'étape 1 : d'abord, par catégorie de compétence, une ligne de
 * pastilles colorées par statut (`success` / `warning` / `destructive`, comme le tableau
 * de gauche) avec le nom de la compétence en info-bulle ; puis, chargés à la demande,
 * un radar `primary` par catégorie d'au moins trois compétences (sommets colorés par
 * statut) et les expériences sur une frise temporelle, ou en barres quand une période
 * ne se lit pas. Lacunes et détail des expériences restent dans la colonne de gauche.
 */
export function MatchingReadout({ analysis, isAnalyzing }: MatchingReadoutProps) {
  const rows = useMemo(() => buildCategoryDots(analysis?.skillMatches ?? []), [analysis?.skillMatches]);
  const groups = useMemo(
    () => selectRadarGroups(groupSkillsByCategory(analysis?.skillMatches ?? [])).filter((g) => g.hasRadar),
    [analysis?.skillMatches],
  );
  const bars = useMemo(
    () => buildExperienceBars(analysis?.experienceRelevance ?? []),
    [analysis?.experienceRelevance],
  );
  const referenceDate = useMemo(() => new Date(), []);
  const timeline = useMemo(() => buildExperienceTimeline(bars, referenceDate), [bars, referenceDate]);

  return (
    <Panel aria-labelledby="matching-readout-heading">
      <PanelHeader
        id="matching-readout-heading"
        icon={BarChart3}
        title="Lecture du matching"
        count={rows.length > 0 ? `${rows.length} catégorie${rows.length > 1 ? 's' : ''}` : undefined}
        description="Compétences par catégorie et par statut, radar, frise des expériences."
      />
      <PanelBody>
        {rows.length > 0 ? (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-3">
              <SubHeading count={rows.length}>Compétences par catégorie</SubHeading>
              <ul className="flex flex-col gap-4">
                {rows.map((row) => (
                  <CategoryDotsRow key={row.category} row={row} />
                ))}
              </ul>
            </div>
            <MatchingCharts groups={groups} bars={bars} timeline={timeline} />
          </div>
        ) : isAnalyzing ? (
          <ul className="flex flex-col gap-4" aria-busy="true" aria-label="Analyse des compétences en cours">
            {[0, 1, 2].map((i) => (
              <li key={i} className="flex flex-col gap-1.5">
                <Skeleton className="h-3.5 w-1/3 animate-none" />
                <Skeleton className="h-3 w-full animate-none rounded-sm" />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Les compétences apparaîtront après l’analyse.</p>
        )}
      </PanelBody>

      {rows.length > 0 ? (
        <PanelFooter>
          <dl className="flex flex-wrap gap-x-4 gap-y-1">
            {SEGMENTS.map((seg) => (
              <div key={seg.key} className="flex items-center gap-1.5">
                <dt className="sr-only">{seg.label}</dt>
                <span className={cn('inline-block h-3 w-3 rounded-sm', seg.className)} aria-hidden />
                <dd>{seg.label}</dd>
              </div>
            ))}
          </dl>
        </PanelFooter>
      ) : null}
    </Panel>
  );
}
