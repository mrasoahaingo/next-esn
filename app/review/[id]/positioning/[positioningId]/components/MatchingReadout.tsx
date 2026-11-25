'use client';

import { useMemo } from 'react';
import dynamic from 'next/dynamic';
import { BarChart3 } from 'lucide-react';
import type { PositioningAnalysis } from '@/lib/schema';
import { Skeleton } from '@/components/ui/skeleton';
import { Panel, PanelBody, PanelFooter, PanelHeader } from '@/components/app/panel';
import {
  buildExperienceBars,
  computeCategoryCoverage,
  groupSkillsByCategory,
  selectRadarGroups,
  type CategoryCoverage,
} from './matching-readout';

interface MatchingReadoutProps {
  analysis: Partial<PositioningAnalysis> | null;
  isAnalyzing: boolean;
}

const SEGMENTS: ReadonlyArray<{
  key: 'strong' | 'partial' | 'missing';
  label: string;
  className: string;
}> = [
  { key: 'strong', label: 'Fort', className: 'bg-primary' },
  { key: 'partial', label: 'Partiel', className: 'bg-primary/60' },
  { key: 'missing', label: 'Manquant', className: 'bg-primary/30' },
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

function CoverageBar({ row }: { row: CategoryCoverage }) {
  return (
    <li className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 truncate text-sm text-foreground">{row.category}</span>
        <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
          {row.coveragePercent} %
        </span>
      </div>
      <div
        className="flex h-2 w-full overflow-hidden rounded-full bg-muted"
        role="img"
        aria-label={describeRow(row)}
      >
        {SEGMENTS.map((seg) => {
          const count = row[seg.key];
          if (count === 0) return null;
          return (
            <span
              key={seg.key}
              className={seg.className}
              style={{ width: `${(count / row.total) * 100}%` }}
            />
          );
        })}
      </div>
    </li>
  );
}

/**
 * Panneau de droite de l'étape 1 : d'abord une barre par catégorie de compétence,
 * une seule teinte (`primary`) dont la clarté dit le niveau ; puis, chargés à la
 * demande, un radar `primary` par catégorie (liste à pastilles sous trois
 * compétences) et la pertinence des expériences en barres colorées par statut.
 * Lacunes et détail des expériences restent dans la colonne de gauche.
 */
export function MatchingReadout({ analysis, isAnalyzing }: MatchingReadoutProps) {
  const rows = useMemo(
    () => computeCategoryCoverage(analysis?.skillMatches ?? []),
    [analysis?.skillMatches],
  );
  const groups = useMemo(
    () => selectRadarGroups(groupSkillsByCategory(analysis?.skillMatches ?? [])),
    [analysis?.skillMatches],
  );
  const bars = useMemo(
    () => buildExperienceBars(analysis?.experienceRelevance ?? []),
    [analysis?.experienceRelevance],
  );

  return (
    <Panel aria-labelledby="matching-readout-heading">
      <PanelHeader
        id="matching-readout-heading"
        icon={BarChart3}
        title="Lecture du matching"
        count={rows.length > 0 ? `${rows.length} catégorie${rows.length > 1 ? 's' : ''}` : undefined}
        description="Couverture par catégorie, radar des compétences et pertinence des expériences."
      />
      <PanelBody>
        {rows.length > 0 ? (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-3">
              <SubHeading count={rows.length}>Couverture par catégorie</SubHeading>
              <ul className="flex flex-col gap-4">
                {rows.map((row) => (
                  <CoverageBar key={row.category} row={row} />
                ))}
              </ul>
            </div>
            <MatchingCharts groups={groups} bars={bars} />
          </div>
        ) : isAnalyzing ? (
          <ul className="flex flex-col gap-4" aria-busy="true" aria-label="Analyse des compétences en cours">
            {[0, 1, 2].map((i) => (
              <li key={i} className="flex flex-col gap-1.5">
                <Skeleton className="h-3.5 w-1/3 animate-none" />
                <Skeleton className="h-2 w-full animate-none rounded-full" />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Les barres apparaîtront après l’analyse.</p>
        )}
      </PanelBody>

      {rows.length > 0 ? (
        <PanelFooter>
          <dl className="flex flex-wrap gap-x-4 gap-y-1">
            {SEGMENTS.map((seg) => (
              <div key={seg.key} className="flex items-center gap-1.5">
                <dt className="sr-only">{seg.label}</dt>
                <span className={`inline-block h-2 w-4 rounded-full ${seg.className}`} aria-hidden />
                <dd>{seg.label}</dd>
              </div>
            ))}
          </dl>
        </PanelFooter>
      ) : null}
    </Panel>
  );
}
