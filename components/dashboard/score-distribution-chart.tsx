import { BarChart3 } from 'lucide-react';
import { Panel, PanelBody, PanelHeader } from '@/components/app/panel';
import { cn } from '@/lib/utils';
import { PanelEmpty } from './panel-empty';

interface ScoreDistributionChartProps {
  scoreDistribution: { range: string; count: number }[];
  analyzedCount: number;
}

/**
 * Distribution des scores de matching en quatre tranches, dans un panneau : la
 * meilleure tranche en haut, une barre par tranche à l'échelle de la plus
 * fournie, le compte au bout. Une seule teinte, `primary` ; quatre barres ne
 * demandent pas une bibliothèque de graphiques, et le compte se lit sans survol.
 */
export function ScoreDistributionChart({
  scoreDistribution,
  analyzedCount,
}: ScoreDistributionChartProps): React.JSX.Element {
  const max = Math.max(0, ...scoreDistribution.map((d) => d.count));
  const hasData = max > 0;
  const rows = [...scoreDistribution].reverse();

  return (
    <Panel aria-labelledby="score-distribution-title">
      <PanelHeader
        id="score-distribution-title"
        icon={BarChart3}
        title="Distribution des scores"
        count={analyzedCount > 0 ? analyzedCount : undefined}
      />
      <PanelBody padded={hasData}>
        {hasData ? (
          <ol className="flex flex-col gap-3">
            {rows.map((row) => (
              <li
                key={row.range}
                className="grid grid-cols-[3.25rem_minmax(0,1fr)_1.5rem] items-center gap-3"
              >
                <span
                  className={cn(
                    'font-mono text-xs tabular-nums',
                    row.count > 0 ? 'text-foreground' : 'text-muted-foreground',
                  )}
                >
                  {row.range.replace('-', '–')}
                </span>
                <span className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                  {row.count > 0 ? (
                    <span
                      className="block h-full min-w-1.5 rounded-full bg-primary"
                      style={{ width: `${(row.count / max) * 100}%` }}
                    />
                  ) : null}
                </span>
                <span
                  className={cn(
                    'text-right font-mono text-sm tabular-nums',
                    row.count > 0 ? 'text-foreground' : 'text-muted-foreground',
                  )}
                >
                  {row.count}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <PanelEmpty
            icon={BarChart3}
            title="Aucun score à distribuer."
            description="Les tranches se remplissent avec les analyses."
            action={{ label: 'Créer un positionnement', href: '/cvs' }}
          />
        )}
      </PanelBody>
    </Panel>
  );
}
