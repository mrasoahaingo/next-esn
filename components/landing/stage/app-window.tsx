import { ChevronRight, PanelLeftIcon } from 'lucide-react';
import { buildBreadcrumbs, type CrumbParams } from '@/components/app-breadcrumbs';
import { cn } from '@/lib/utils';

/**
 * La coque de l'app dans une scène de la visite (quick-261204-pej) : pas de
 * fenêtre macOS (l'app n'en a pas), l'en-tête de 48 px de `AppHeader` avec la
 * bascule de la barre latérale et le vrai fil d'Ariane (`buildBreadcrumbs`,
 * même chemin que l'écran imité). `AppHeader` lui-même ne peut pas venir ici
 * (Clerk, routeur) : son balisage est repris, classes comprises, sans liens ni
 * sélecteur d'organisation. Garde la classe `ss-window` : les règles de
 * cadrage des scènes (stage.css) la visent.
 */
export function AppWindow({
  path,
  params,
  className,
  children,
}: {
  /** Chemin de l'écran imité, pour son fil d'Ariane. */
  path: string;
  params?: CrumbParams;
  className?: string;
  children: React.ReactNode;
}): React.JSX.Element {
  const crumbs = buildBreadcrumbs(path, params);
  return (
    <div className={cn('ss-window eg-appwin eg-app', className)}>
      <div
        className="eg-appwin__bar flex h-12 shrink-0 items-center gap-2 border-b border-(--glass-line) bg-bar px-3 shadow-[inset_0_1px_0_var(--panel-top)]"
        aria-hidden
      >
        <span className="grid size-7 shrink-0 place-items-center text-muted-foreground">
          <PanelLeftIcon className="size-4" />
        </span>
        <ol className="flex min-w-0 flex-1 items-center gap-1 text-sm">
          {crumbs.map((crumb, i) => {
            const isLast = i === crumbs.length - 1;
            return (
              <li key={`${crumb.label}-${i}`} className="flex min-w-0 items-center gap-1">
                {i > 0 ? <ChevronRight className="size-3.5 shrink-0 text-muted-foreground/60" /> : null}
                <span className={cn('truncate', isLast ? 'font-medium text-foreground' : 'text-muted-foreground')}>
                  {crumb.label}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="ss-window__body">{children}</div>
    </div>
  );
}
