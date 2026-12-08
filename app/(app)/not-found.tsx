import { NotFoundPage, notFoundMetadata } from '@/components/site/not-found-page';

export const metadata = notFoundMetadata;

// notFound() d'une page de l'app : la 404 s'affiche dans la coque.
export default function AppNotFound() {
  return <NotFoundPage />;
}
