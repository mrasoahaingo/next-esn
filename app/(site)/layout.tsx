import { RootProviders } from '@/components/root-providers';

// Pages publiques (landing, connexion, inscription) : statiques, sans la coque
// de l'app ni son JavaScript. La session n'y est connue qu'une fois clerk-js
// chargé (bascule « Se connecter » / « Ouvrir l'app »).
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <RootProviders>{children}</RootProviders>;
}
