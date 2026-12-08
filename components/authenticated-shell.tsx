'use client';

import { RedirectToSignIn, useAuth } from '@clerk/nextjs';
import { usePathname } from 'next/navigation';
import { UnifiedSidebar } from '@/components/unified-sidebar';
import { OrgBrandingProvider } from '@/components/org-branding-provider';
import { AppHeader } from '@/components/app-header';
import { OnboardingModal } from '@/components/onboarding-modal';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { isAppPath, matchesPrefix, ORG_SELECTION_PREFIX } from '@/lib/config/app-routes';

export function AuthenticatedShell({ children }: { children: React.ReactNode }) {
  const { isLoaded, userId } = useAuth();
  const pathname = usePathname();

  // Posée par app/(app)/layout.tsx seulement : les pages publiques (groupe
  // `(site)`, 404 d'un chemin inconnu) n'ont pas de coque. Garde-fou si une page
  // publique passait par ici : rendue telle quelle, avec son propre `main`.
  if (!isAppPath(pathname)) {
    return <>{children}</>;
  }

  // Le layout `(app)` lit la session côté serveur (`ClerkProvider dynamic`) :
  // `isLoaded` est vrai dès le rendu serveur, cet écran ne s'affiche plus
  // qu'en cas de session illisible.
  if (!isLoaded) {
    return (
      <div className="app-canvas flex h-svh items-center justify-center text-muted-foreground text-sm">
        Chargement…
      </div>
    );
  }

  if (!userId) {
    if (matchesPrefix(pathname, ORG_SELECTION_PREFIX)) {
      return (
        <div className="flex h-svh overflow-hidden">
          <main className="flex-1 overflow-y-auto">{children}</main>
        </div>
      );
    }
    return <RedirectToSignIn />;
  }

  return (
    <OrgBrandingProvider>
      {/* La toile (r37) : la page gris lavande et ses fuites pastel, sous le
          volet et l'en-tête translucides ; le `main` défile dessus, transparent. */}
      <SidebarProvider className="app-canvas">
        <UnifiedSidebar />
        <SidebarInset className="flex flex-col overflow-hidden bg-transparent">
          <AppHeader />
          <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</main>
        </SidebarInset>
        <OnboardingModal />
      </SidebarProvider>
    </OrgBrandingProvider>
  );
}
