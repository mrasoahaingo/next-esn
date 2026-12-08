import { RootProviders } from '@/components/root-providers';
import { AuthenticatedShell } from '@/components/authenticated-shell';

// Pages de l'app : la session est lue côté serveur (`dynamic`), la coque
// (volet, en-tête) est rendue dès le HTML et les requêtes React Query partent à
// l'hydratation, sans attendre que clerk-js soit téléchargé et démarré.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <RootProviders dynamic>
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </RootProviders>
  );
}
