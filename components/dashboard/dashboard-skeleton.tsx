import { Panel } from '@/components/app/panel';
import { Skeleton } from '@/components/ui/skeleton';

const SKELETON = 'motion-reduce:animate-none';

function PanelHeaderSkeleton({ titleWidth = 'w-40' }: { titleWidth?: string }): React.JSX.Element {
  return (
    <div className="flex items-center gap-2.5 border-b border-(--glass-line) px-4 py-3">
      <Skeleton className={`size-4 rounded-sm ${SKELETON}`} />
      <Skeleton className={`h-4 ${titleWidth} ${SKELETON}`} />
    </div>
  );
}

/**
 * Squelette du tableau de bord, à la forme des panneaux : quatre cartes KPI ;
 * à gauche la file « À reprendre », le tableau des positionnements et les
 * compétences ; à droite le pipeline et la distribution des scores (« Temps
 * passé » n'est rendu qu'avec des mesures, il n'a pas de squelette). Pas de
 * spinner centré.
 */
export function DashboardSkeleton(): React.JSX.Element {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Chargement du tableau de bord">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="glass-card flex flex-col gap-2 rounded-xl p-4">
            <Skeleton className={`h-3 w-24 ${SKELETON}`} />
            <Skeleton className={`h-7 w-16 ${SKELETON}`} />
            <Skeleton className={`h-3 w-28 ${SKELETON}`} />
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-12 lg:items-start">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-8">
          {/* À reprendre : avatar, deux lignes, piste d'état. */}
          <Panel>
            <PanelHeaderSkeleton titleWidth="w-28" />
            <div className="divide-y divide-border">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="flex items-center gap-3 px-4 py-2.5">
                  <Skeleton className={`size-6 rounded-full ${SKELETON}`} />
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <Skeleton className={`h-4 w-40 ${SKELETON}`} />
                    <Skeleton className={`h-3 w-56 max-w-full ${SKELETON}`} />
                  </div>
                  <Skeleton className={`h-4 w-28 ${SKELETON}`} />
                </div>
              ))}
            </div>
          </Panel>
          {/* Derniers positionnements : le tableau. */}
          <Panel>
            <PanelHeaderSkeleton titleWidth="w-48" />
            <div className="divide-y divide-border">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="flex items-center gap-3 px-4 py-2.5">
                  <Skeleton className={`size-6 rounded-full ${SKELETON}`} />
                  <Skeleton className={`h-4 w-32 ${SKELETON}`} />
                  <Skeleton className={`h-4 flex-1 ${SKELETON}`} />
                  <Skeleton className={`h-4 w-8 ${SKELETON}`} />
                  <Skeleton className={`h-6 w-20 rounded-full ${SKELETON}`} />
                  <Skeleton className={`h-3 w-14 ${SKELETON}`} />
                </div>
              ))}
            </div>
          </Panel>
          {/* Compétences demandées : le nom et le taux, la barre dessous. */}
          <Panel>
            <PanelHeaderSkeleton titleWidth="w-52" />
            <div className="grid gap-x-8 gap-y-4 p-4 md:grid-cols-2">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <Skeleton className={`h-4 w-36 ${SKELETON}`} />
                    <Skeleton className={`h-3 w-8 ${SKELETON}`} />
                  </div>
                  <Skeleton className={`h-1.5 w-full rounded-full ${SKELETON}`} />
                </div>
              ))}
            </div>
          </Panel>
        </div>
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-4">
          {/* Pipeline : une barre, cinq lignes. */}
          <Panel>
            <PanelHeaderSkeleton titleWidth="w-32" />
            <div className="px-4 pt-4 pb-2">
              <Skeleton className={`h-2 w-full rounded-full ${SKELETON}`} />
              <div className="mt-3">
                {Array.from({ length: 5 }, (_, i) => (
                  <div key={i} className="flex h-8 items-center justify-between">
                    <Skeleton className={`h-6 w-24 rounded-full ${SKELETON}`} />
                    <Skeleton className={`h-4 w-5 ${SKELETON}`} />
                  </div>
                ))}
              </div>
            </div>
          </Panel>
          {/* Distribution des scores : quatre tranches. */}
          <Panel>
            <PanelHeaderSkeleton titleWidth="w-40" />
            <div className="flex flex-col gap-3 p-4">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="grid h-5 grid-cols-[3.25rem_minmax(0,1fr)_1.5rem] items-center gap-3">
                  <Skeleton className={`h-3 w-11 ${SKELETON}`} />
                  <Skeleton className={`h-2 w-full rounded-full ${SKELETON}`} />
                  <Skeleton className={`h-3 w-4 justify-self-end ${SKELETON}`} />
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
