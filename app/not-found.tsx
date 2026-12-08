import { RootProviders } from '@/components/root-providers';
import { NotFoundPage, notFoundMetadata } from '@/components/site/not-found-page';

export const metadata = notFoundMetadata;

// Chemin inconnu : rendu sous le seul layout racine, il pose ses fournisseurs
// (statiques, comme les pages publiques) pour la bascule « Se connecter » / « Ouvrir l'app ».
export default function NotFound() {
  return (
    <RootProviders>
      <NotFoundPage />
    </RootProviders>
  );
}
