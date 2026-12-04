---
phase: quick
plan: 261204-lof
type: execute
wave: 1
depends_on: []
autonomous: true
requirements: [QUICK-261204-lof]
files_modified:
  - app/globals.css
  - app/layout.tsx
  - components/ui/button.tsx
  - components/ui/input.tsx
  - components/ui/textarea.tsx
  - components/app/panel.tsx
  - components/app/kpi-card.tsx
  - components/app/page-header.tsx
  - components/app/status-badge.tsx
  - components/authenticated-shell.tsx
  - components/app-header.tsx
  - components/unified-sidebar.tsx
  - components/dashboard/dashboard-skeleton.tsx
  - components/dashboard/cv-dropzone.tsx
  - app/(dashboard)/dashboard/page.tsx
  - DESIGN.md
must_haves:
  truths:
    - "L'app connectée (coque, tableau de bord, et par les jetons toutes les pages) reprend la direction « Verre doux » de la landing : page gris lavande avec fuites pastel bornées, panneaux blancs translucides à la recette givrée (fil blanc, bordure blanche intérieure, filet, sur-bordure, ombres courtes), bouton principal en pilule azur brillante, bouton secondaire en pilule sombre brillante, boutons `outline` en puce givrée, surfaces d'interface teintées azur-lavande, jamais de gris neutre"
    - "Aucun `backdrop-filter` sur les panneaux (la barre latérale et l'en-tête de la coque peuvent en porter un, comme la nav de la landing) ; aucune couche de dégradé de la hauteur d'une page qui défile ; thème clair par défaut, thème sombre « Nuit » cohérent (mêmes recettes, teinte 285)"
    - "tsc et eslint propres ; vitest inchangé"
  artifacts:
    - path: "app/globals.css"
      provides: "Jetons « Verre doux » (clair) et « Nuit » (sombre), recettes de panneau et de pilules en `@utility`, fuites pastel de la toile"
    - path: "components/ui/button.tsx"
      provides: "default = pilule azur, secondary = pilule sombre, outline = puce givrée, rayon pilule"
    - path: "components/app/panel.tsx"
      provides: "Panel sur la recette givrée (`glass-card`)"
  key_links:
    - from: "components/authenticated-shell.tsx"
      to: "app/globals.css (.app-canvas)"
      via: "la toile de la coque porte les fuites pastel ; SidebarInset et main transparents dessus"
---

# Quick 261204-lof — Le tableau de bord en « Verre doux »

Demande de l'utilisateur du 2026-12-04 : « Adapte le design du dashboard avec le design de la landing page. » Jusqu'ici DESIGN.md séparait deux systèmes (landing « Verre doux » sous `.eg`, app « Graphite Pro » shadcn sans verre). Décision : l'établi rejoint la direction de la landing par ses jetons et ses trois briques (panneau, bouton, toile), sans toucher à la composition des écrans ni aux scènes déjà reportées (r31–r36).

## Tâches

1. **Jetons et recettes** (`app/globals.css`, `app/layout.tsx`) : palette « Verre doux » en clair (paper 93,5 % 295, encres violacées, azur 55 % 264, surfaces d'UI teintées 275, statuts de la landing), « Nuit » en sombre (teinte 285) ; rayons 12 / 16 / 22 px ; `--panel-shadow*`, `--pill-*` ; utilitaires `glass-card`, `glass-card-sm`, `pill-azur`, `pill-dark`, `pill-quiet`, `app-canvas` (fuites bornées) ; `glass-panel` et `title-gradient` (pages réglages / admin, pas encore refaites) remappés sur la recette ; Albert Sans en `font-display` ; thème clair par défaut.
2. **Briques** : `Button` (pilules), `Input` / `Textarea` (champ blanc translucide), `Panel`, `KpiCard`, `PageHeader` (h1 en Albert Sans), `StatusBadge`, squelette et zone de dépôt du tableau de bord, alerte d'erreur du tableau de bord.
3. **Coque** : toile à fuites (`AuthenticatedShell`), barre latérale et en-tête translucides (`UnifiedSidebar`, `AppHeader`). Contrôle visuel sur une page d'aperçu temporaire hors connexion (supprimée ensuite). DESIGN.md : préambule et historique r37, seconde partie « L'établi » mise à jour (verre admis par les jetons, recettes partagées).
