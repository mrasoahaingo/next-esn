import Link from 'next/link';
import { FileText, ListTodo } from 'lucide-react';
import { InitialsAvatar } from '@/components/app/initials-avatar';
import { Panel, PanelBody, PanelFooter, PanelHeader } from '@/components/app/panel';
import { StatusBadge } from '@/components/app/status-badge';
import { CvStepTrack } from '@/components/cvs/cv-step-track';
import { formatRelativeDate } from './dashboard-format';
import type { ToReviewItem, ToReviewQueue } from './dashboard-stats';

const FOOTER_LINK =
  'shrink-0 whitespace-nowrap rounded-sm text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

/** Ce que la deuxième ligne dit : pour une fiche à relire, le métier du candidat ; sinon ce qui s'est passé. */
function detail(item: ToReviewItem): string {
  if (item.tone === 'review') return item.candidateTitle ?? item.reason;
  return item.kind === 'positioning' && item.candidateName ? `Positionnement · ${item.reason}` : item.reason;
}

/**
 * « À reprendre » : la file de travail du matin, en tête de page. Ce qui a
 * échoué, ce que l'IA fait en ce moment, puis les fiches de CV qui attendent
 * une relecture ; chaque ligne est un lien direct. Le compteur dit toute la
 * file, le pied mène aux CV à relire quand la liste est coupée. Quand il n'y a
 * rien, une ligne « Tout est à jour » (ce n'est pas un vide à corriger).
 */
export function ToReview({ queue }: { queue: ToReviewQueue }): React.JSX.Element {
  const { items, total, reviewTotal } = queue;
  const hidden = total - items.length;

  return (
    <Panel aria-labelledby="to-review-title">
      <PanelHeader id="to-review-title" icon={ListTodo} title="À reprendre" count={total > 0 ? total : undefined} />
      <PanelBody padded={false}>
        {items.length === 0 ? (
          <div className="flex flex-wrap items-center gap-2.5 px-4 py-3 text-xs text-muted-foreground">
            <StatusBadge tone="ok">Tout est à jour</StatusBadge>
            <span>Aucun CV à relire, aucun travail en cours ni en échec.</span>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {items.map((item) => (
              <li key={`${item.kind}-${item.id}`}>
                <Link
                  href={item.href}
                  className="flex items-center gap-3 px-4 py-2.5 transition-colors duration-[120ms] ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
                >
                  {item.candidateName ? (
                    <InitialsAvatar name={item.candidateName} size="sm" />
                  ) : (
                    <span
                      className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground"
                      aria-hidden
                    >
                      <FileText className="size-3.5" />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-foreground">
                      {item.candidateName ??
                        (item.kind === 'cv' ? `CV du ${formatRelativeDate(item.created_at)}` : 'Positionnement')}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {detail(item)} · {formatRelativeDate(item.created_at)}
                    </span>
                  </span>
                  {item.kind === 'cv' && item.status ? (
                    /* r31 : la même piste d'état que la liste des CV (sans bouton : la ligne est un lien).
                       Sur téléphone, les trois points seuls : le nom du candidat garde la place. */
                    <CvStepTrack status={item.status} compact className="shrink-0" labelClassName="max-sm:hidden" />
                  ) : (
                    <StatusBadge tone={item.tone === 'error' ? 'err' : 'warn'}>
                      {item.tone === 'error' ? 'Échec' : 'En cours'}
                    </StatusBadge>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </PanelBody>
      {hidden > 0 ? (
        <PanelFooter>
          <p>
            <span className="font-mono tabular-nums text-foreground">{items.length}</span> sur{' '}
            <span className="font-mono tabular-nums text-foreground">{total}</span>
          </p>
          {reviewTotal > 0 ? (
            <Link href="/cvs?status=reviewing" className={FOOTER_LINK}>
              {reviewTotal > 1 ? `Voir les ${reviewTotal} CV à relire` : 'Voir le CV à relire'}
            </Link>
          ) : (
            <Link href="/cvs" className={FOOTER_LINK}>
              Voir tous les CV
            </Link>
          )}
        </PanelFooter>
      ) : null}
    </Panel>
  );
}
