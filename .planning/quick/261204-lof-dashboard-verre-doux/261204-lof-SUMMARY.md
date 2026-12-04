---
phase: quick
plan: 261204-lof
status: complete
date: 2026-12-04
---

# Quick 261204-lof — Le tableau de bord en « Verre doux »

Commit : fcbfcf9.

## Fait

- **Jetons** (`app/globals.css`) : thème clair « Verre doux » (page gris lavande 93,5 % / 295, encres violacées, azur 55 % / 264, surfaces d'interface teintées 275, statuts de la landing, `border` et `input` en encre translucide), thème sombre « Nuit » (teinte 285, panneaux en blanc très translucide, pilule secondaire inversée en clair), rayons 12 / 16 / 22 px (`--radius` 0,75 rem, `xl` et `2xl` dérivés), `--panel-shadow` / `--panel-shadow-sm` et `--pill-*` repris de `landing.css`, Albert Sans en `font-display`. Thème clair par défaut (`app/layout.tsx`).
- **Recettes** en `@utility` : `glass-card` / `glass-window` (panneau givré), `pill-azur` / `pill-dark` / `pill-quiet`, `app-canvas` (toile et deux nappes pastel bornées, `::before` / `::after` absolus sur la coque qui ne défile pas). Les anciens `glass-panel`, `app-surface`, `title-gradient`, `neon-ring`, `violet-ring`, `grid-noise`, `animate-shimmer` sont remappés dessus : les pages réglages, modèles et administration suivent sans être touchées.
- **Briques** : `Button` (default = pilule azur brillante, secondary = pilule sombre, outline = puce givrée, rayon pilule sauf dans un groupe, levée d'un pixel au survol, enfoncement à l'appui) ; `Input` / `Textarea` en `bg-field` ; `Panel`, `KpiCard`, squelette du tableau de bord, zone de dépôt (panneau) et alerte d'erreur sur `glass-card` ; filets de panneau en `--glass-line` ; `Dialog` / `AlertDialog` sur `popover` avec `--panel-shadow` et rayon 22 px ; `PageHeader` : h1 en Albert Sans 600 / −0,03 em, et le titre garde 14 rem avant que les actions ne passent à la ligne.
- **Coque** : `SidebarProvider` en `app-canvas`, `SidebarInset` et `main` transparents ; volet et en-tête translucides (`--sidebar`, `--bar`) avec flou de fond (les deux seuls `backdrop-filter` de l'app, comme la nav de la landing) ; sélecteur d'organisation et `kbd` ⌘K en pilule.
- `DESIGN.md` : préambule (les deux systèmes sur la même direction), historique r37, « Couleurs » (toile, panneau, champ, boutons), composants partagés (coque), « Toile et panneaux » ; `tokens.css` : en-tête et commentaires.

## Vérifié

- tsc (une erreur préexistante et étrangère dans `lib/utils/cv-sanitize.ts` L155, non touchée), eslint (0 erreur, avertissements préexistants), vitest (385 tests).
- Page d'aperçu temporaire `/apercu-etabli` (supprimée) dans le navigateur Orca, avec la coque et les six panneaux du tableau de bord sur des données fictives : 1440 × 900 en clair et en sombre, 390 × 844 en clair. Fuites azur et lilas visibles en haut, panneaux givrés avec leur sur-bordure, pilules azur / sombre / givrée, volet translucide, h1 en Albert Sans. Le seul problème signalé par Next était l'hydratation des dates relatives de la page d'aperçu elle-même (`Date.now()`), sans rapport avec le code livré.

## Non vérifié

- Le vrai tableau de bord et les autres écrans (CV, missions, positionnement, réglages) derrière la connexion : ni le navigateur Orca ni Chrome n'avaient de session Clerk, et je ne me connecte pas à la place de l'utilisateur. Les composants Clerk (`UserButton`, `OrganizationSwitcher`) sur la nouvelle palette restent à regarder.
- Le défilement au trackpad avec le flou de fond du volet et de l'en-tête (deux couches fixes, qui ne défilent pas : le cas que l'utilisateur avait trouvé saccadé sur la landing était des panneaux floutés qui défilaient).
