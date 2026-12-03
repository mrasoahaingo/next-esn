---
phase: quick
plan: 261203-vjj
type: execute
wave: 1
depends_on: [261203-uj1]
autonomous: true
requirements: [QUICK-261203-vjj]
files_modified:
  - app/landing.css
  - components/landing/landing.tsx
  - components/landing/bento/bento.css
  - components/landing/hero/hero-stage.css
  - components/auth/auth-screen.tsx
  - DESIGN.md
must_haves:
  truths:
    - "Page claire gris-lavande avec des fuites de lumière pastel fixes (azur, rose, pêche, lilas) ; azur = primaire (boutons, accents) ; foncé = secondaire (pilules sombres brillantes : nav, final)"
    - "Héros centré façon référence Dribbble : puce, titre, chapeau, deux pilules, puis la fenêtre produit centrée (≤ 56rem) avec sa pile et ses satellites ; plus de bande azur"
    - "Panneaux « verre doux » (skeu) : blanc translucide en dégradé, liseré blanc intérieur, filet extérieur, ombres en couches ; tuiles du bento teintées pastel ; fiabilité et final en panneaux givrés clairs"
    - "Pilules brillantes : primaire azur (reflet haut, ombre azur), secondaire sombre (reflet haut, halo azur) ; nav en pilule givrée dès le haut de page"
    - "Pied de page : le mot-symbole géant fondu (logo script d'origine)"
    - "Aucun backdrop-filter hors nav/menu, aucune animation liée au défilement ajoutée ; animations d'interface intactes ; contraste ≥ 4.5:1"
  artifacts:
    - path: "app/landing.css"
      provides: "Jetons « verre clair », recette de panneau partagée, pilules, héros centré, fuites de lumière"
  key_links:
    - from: "components/landing/landing.tsx"
      to: "app/landing.css (.eg-hero--centre, .eg-foot__mark)"
      via: "héros recomposé, mot-symbole du pied"
---

<objective>
Nouvelle direction demandée le 2026-12-03 (3ᵉ retour) : thème clair, primaire azur, secondaire foncé, UI « glassy / skeumorphique » comme la référence Dribbble « Retainable » (page lavande claire, fuites pastel, panneaux blancs translucides à ombres douces, pilules sombres brillantes, bento pastel, mot-symbole géant au pied). Animations d'interface gardées, pas de flou de fond (le défilement doit rester fluide).
</objective>

<tasks>
<task type="auto">
  <name>Task 1 : jetons, panneaux, pilules, fuites de lumière</name>
  <files>app/landing.css, components/landing/bento/bento.css</files>
  <action>Base de jetons claire lavande ; recette de panneau partagée (.eg-glass, .eg-trust, .eg-tile, .eg-frost, .eg-glass--azur) ; boutons azur et sombre brillants ; nav pilule permanente ; fuites pastel en pseudo-élément absolu de la page (pas de background-attachment: fixed).</action>
  <verify>Captures Chrome ; script de contraste.</verify>
  <done>Panneaux et pilules conformes à la référence, aucun backdrop-filter hors nav.</done>
</task>
<task type="auto">
  <name>Task 2 : héros centré et mot-symbole du pied</name>
  <files>components/landing/landing.tsx, app/landing.css, components/landing/hero/hero-stage.css</files>
  <action>Héros en colonne centrée (puce, titre, chapeau, pilules) puis la fenêtre ≤ 56rem centrée avec satellites ; suppression de la bande azur et de son décor ; mot-symbole géant fondu au pied.</action>
  <verify>Captures ; démo du héros toujours jouée (satellites, 2/3 relus).</verify>
  <done>Héros et pied conformes.</done>
</task>
</tasks>
