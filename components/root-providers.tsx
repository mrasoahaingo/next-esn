import { ClerkProvider } from '@clerk/nextjs';
import { frFR } from '@clerk/localizations';
import { ThemeProvider } from '@/components/theme-provider';
import { QueryProvider } from '@/components/query-provider';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/sonner';
import { AuthQuerySync } from '@/components/auth-query-sync';

// Champs Clerk sans texte indicatif (le libellé suffit) ; « Create a password »
// venait d'une clé absente de frFR. Les messages d'erreur les plus vus sont
// réécrits en français courant (frFR les calque sur l'anglais).
const clerkLocalization = {
  ...frFR,
  formFieldInputPlaceholder__signUpPassword: '',
  formFieldInputPlaceholder__password: '',
  formFieldInputPlaceholder__emailAddress: '',
  unstable__errors: {
    ...frFR.unstable__errors,
    form_identifier_not_found: 'Aucun compte n’utilise cette adresse. Vérifiez-la ou créez un compte.',
    form_identifier_exists__email_address: 'Un compte utilise déjà cette adresse. Connectez-vous ou choisissez une autre adresse.',
    form_password_incorrect: 'Mot de passe incorrect. Réessayez ou réinitialisez-le.',
    form_password_or_identifier_incorrect: 'L’adresse e-mail ou le mot de passe est incorrect. Réessayez ou utilisez une autre méthode.',
    form_password_validation_failed: 'Mot de passe incorrect.',
    form_password_pwned: 'Ce mot de passe figure dans une fuite de données connue. Choisissez-en un autre.',
    form_password_pwned__sign_in: 'Ce mot de passe figure dans une fuite de données connue. Réinitialisez-le.',
    form_param_format_invalid__email_address: 'Saisissez une adresse e-mail valide.',
    form_param_nil: 'Ce champ est obligatoire.',
    form_code_incorrect: 'Code incorrect.',
  },
} as typeof frFR;

const clerkAppearance = {
  elements: {
    card: 'bg-card border border-border shadow-xl',
    formButtonPrimary: 'bg-accent text-accent-foreground hover:bg-accent/90',
    footerActionLink: 'text-accent hover:text-accent/80',
    formFieldInput: 'bg-secondary text-foreground border-border',
    formFieldLabel: 'text-foreground',
    headerTitle: 'text-foreground',
    headerSubtitle: 'text-muted-foreground',
    socialButtonsBlockButton: 'bg-secondary text-foreground border-border',
    dividerLine: 'bg-border',
    dividerText: 'text-muted-foreground',
    rootBox: 'text-foreground',
    internal: 'text-foreground',
  },
};

/**
 * Fournisseurs communs (Clerk, React Query, thème, info-bulles, toasts), posés
 * par le layout de chaque groupe de routes :
 * - `(site)` (landing, connexion, inscription, 404) : `dynamic` à faux, les pages
 *   restent statiques ; la session n'est connue qu'une fois clerk-js chargé ;
 * - `(app)` : `dynamic`, la session est lue côté serveur (en-têtes posés par le
 *   middleware, sans appel réseau), donc la coque et les requêtes partent dès
 *   l'hydratation au lieu d'attendre clerk-js.
 */
export function RootProviders({
  dynamic = false,
  children,
}: {
  dynamic?: boolean;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <ClerkProvider
      dynamic={dynamic}
      afterSignOutUrl="/sign-in"
      localization={clerkLocalization}
      appearance={clerkAppearance}
    >
      <QueryProvider>
        <AuthQuerySync />
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange>
          <TooltipProvider>
            {children}
            <Toaster position="bottom-right" />
          </TooltipProvider>
        </ThemeProvider>
      </QueryProvider>
    </ClerkProvider>
  );
}
