import { Timer } from 'lucide-react';
import { Measure } from '@/components/app/measure';
import { Panel, PanelBody, PanelHeader } from '@/components/app/panel';
import { formatDurationMs } from './dashboard-format';
import { buildTimeGroups, type TimeByOperation } from './dashboard-stats';

/**
 * « Temps passé » : les durées mesurées par opération, celles de l'IA et celles
 * de l'équipe, chacune avec son sous-total. Ce sont des mesures (pas la
 * formule du « temps gagné ») ; sans mesure, le panneau n'est pas rendu.
 */
export function TimeSpent({ timeByOperation }: { timeByOperation: TimeByOperation }): React.JSX.Element | null {
  const groups = buildTimeGroups(timeByOperation);
  if (groups.length === 0) return null;

  return (
    <Panel aria-labelledby="time-spent-title">
      <PanelHeader id="time-spent-title" icon={Timer} title="Temps passé" description="Durées mesurées, par opération" />
      <PanelBody className="flex flex-col gap-4">
        {groups.map((group) => (
          <dl key={group.label} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3 border-b border-(--glass-line) pb-1.5">
              <dt className="text-xs font-medium text-muted-foreground">{group.label}</dt>
              <dd className="text-sm font-medium text-foreground">
                <Measure text={formatDurationMs(group.totalMs)} unitClassName="text-muted-foreground" />
              </dd>
            </div>
            {group.rows.map((row) => (
              <div key={row.label} className="flex items-baseline justify-between gap-3">
                <dt className="min-w-0 truncate text-sm text-foreground">{row.label}</dt>
                <dd className="shrink-0 text-sm text-foreground">
                  <Measure text={formatDurationMs(row.ms)} unitClassName="text-muted-foreground" />
                </dd>
              </div>
            ))}
          </dl>
        ))}
      </PanelBody>
    </Panel>
  );
}
