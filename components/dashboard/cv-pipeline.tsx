import type { ReactNode } from 'react';
import Link from 'next/link';
import { Upload, Workflow } from 'lucide-react';
import { Panel, PanelBody, PanelHeader } from '@/components/app/panel';
import { StatusBadge } from '@/components/app/status-badge';
import { cvStatus } from '@/components/cvs/cv-status';
import { CV_FILTERS, type CvFilter } from '@/components/cvs/cvs-list';
import { cn } from '@/lib/utils';
import type { PipelineStage } from './dashboard-stats';
import { PanelEmpty } from './panel-empty';

/**
 * Le segment de chaque étape, au ton du point de sa pastille (même statut, même
 * couleur partout) ; « Prêt » et « Généré » partagent le jade, distingués par la clarté.
 */
const STAGE_FILL: Record<PipelineStage['key'], string> = {
  uploaded: 'bg-muted-foreground/45',
  extracting: 'bg-primary',
  reviewing: 'bg-warning-vivid',
  ready: 'bg-success-vivid/55',
  generated: 'bg-success-vivid',
};

const ROW = 'flex h-8 items-center justify-between gap-3 rounded-md px-2';

/** Une étape mène à la liste des CV filtrée quand `/cvs` propose ce filtre. */
function stageHref(key: PipelineStage['key']): string | null {
  return (CV_FILTERS as readonly string[]).includes(key) ? `/cvs?status=${key as CvFilter}` : null;
}

/**
 * Pipeline des CV dans un panneau : une seule barre empilée dit la répartition
 * d'un coup d'œil, cinq lignes dessous donnent le compte de chaque étape et
 * mènent à la liste des CV filtrée. Une étape vide reste à sa place, en retrait.
 * La pastille « En extraction » respire quand un CV y est.
 */
export function CvPipeline({
  stages,
  totalCvs,
  emptyAction,
}: {
  stages: PipelineStage[];
  totalCvs: number;
  /** La zone de dépôt, affichée dans l'état vide. */
  emptyAction: ReactNode;
}): React.JSX.Element {
  const filled = stages.filter((s) => s.count > 0);

  return (
    <Panel aria-labelledby="cv-pipeline-title">
      <PanelHeader
        id="cv-pipeline-title"
        icon={Workflow}
        title="Pipeline des CV"
        count={totalCvs > 0 ? totalCvs : undefined}
      />
      <PanelBody padded={false}>
        {totalCvs === 0 ? (
          <PanelEmpty
            icon={Upload}
            title="Aucun CV importé."
            description="Les CV importés avancent ici, de l’extraction au PDF."
            action={emptyAction}
          />
        ) : (
          <div className="px-2 pt-4 pb-2">
            <div className="mx-2 flex h-2 gap-0.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
              {filled.map((stage) => (
                <span
                  key={stage.key}
                  className={cn('h-full min-w-1.5', STAGE_FILL[stage.key])}
                  style={{ flexGrow: stage.count, flexBasis: 0 }}
                />
              ))}
            </div>
            <ol className="mt-3">
              {stages.map((stage) => {
                const meta = cvStatus(stage.key);
                const href = stage.count > 0 ? stageHref(stage.key) : null;
                const content = (
                  <>
                    <StatusBadge
                      tone={meta.tone}
                      pulse={meta.pulse && stage.count > 0}
                      className={stage.count === 0 ? 'opacity-60' : undefined}
                    >
                      {meta.label}
                    </StatusBadge>
                    <span
                      className={cn(
                        'font-mono text-sm tabular-nums',
                        stage.count > 0 ? 'text-foreground' : 'text-muted-foreground',
                      )}
                    >
                      {stage.count}
                    </span>
                  </>
                );
                return (
                  <li key={stage.key}>
                    {href ? (
                      <Link
                        href={href}
                        aria-label={`${meta.label} : ${stage.count} CV, voir la liste`}
                        className={cn(
                          ROW,
                          'transition-colors duration-[120ms] ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none',
                        )}
                      >
                        {content}
                      </Link>
                    ) : (
                      <div className={ROW}>{content}</div>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </PanelBody>
    </Panel>
  );
}
