---
phase: quick
plan: 261207-roq
type: execute
wave: 1
depends_on: [261204-qr0]
autonomous: true
requirements: [QUICK-261207-roq]
---

# Quick 261207-roq — Défilement fluide de la landing

Demande du 2026-12-07 : « when I scroll the landing page it lags a lot ».

## Diagnostic (mesuré avant le plan)

Sondes Playwright dans le scratchpad de la session (`perf/*.cjs`), Chrome 145 sur M2 Pro (GPU Metal), `next dev` :3100.

- Défilement à la molette, CPU ×1 : 120 i/s la plupart du temps, à-coups de 142 à 433 ms (bento, visite, fiabilité).
- Même passe, **CPU ×4** (machine moyenne, ou ce Mac chargé) : 261 images sur 433 au-delà de 25 ms, pire 1,38 s.
- Page immobile, aucune entrée : fil principal occupé 21 à 51 % **à toutes les positions**, ~240 layouts/s et ~360 recalculs de style/s, même au pied de page. Ce qui tourne hors écran :
  - `BackgroundGradient` (halo de la fenêtre de suivi) : motion anime `background-position` de deux nappes, dont une `blur-xl`, sans fin (≈ 160 écritures de style/s) ;
  - `FlipWords` change la largeur de la puce toutes les 2,8 s → `LiquidGlass` recalcule sa carte de déplacement pixel par pixel en JS, l'encode en PNG (`toBlob`) et remplace son filtre SVG (366 ms de profil sur 30 s) ; à 390 px la puce passe de 2 lignes à 1 et **le héros change de 20 px de haut** : toute la page sous le héros bouge à chaque mot ;
  - `SparklesCore` (pied de page) redessine son canvas à 120 i/s.
- `.eg-hero__window` est un conteneur qui défile (704 px affichés sur 977) : les deux premiers crans de molette au-dessus de la fenêtre la font défiler, la page ne bouge pas ; au trackpad tout le geste y reste accroché.
- Le `Spotlight` garde un calque composité de 2419 × 4796 px (animation `forwards` restée active, flou SVG σ 151).

## Tâches

### 1. La fenêtre du héros ne capte plus le geste

- files: `app/landing.css`
- action: `.eg-hero__window` passe de `overflow-y: auto` à `overflow-y: hidden`. La scène garde `scrollBy` (`hero-stage.tsx`, `reveal`) et `scrollTo` (`hero-review.tsx`), qui marchent sur un conteneur masqué.
- verify: sonde `latch.cjs` : dès le premier cran au-dessus de la fenêtre, `scrollY` avance.
- done: la page défile au premier geste, la scène fait toujours défiler la fenêtre.

### 2. Puce du héros : hauteur stable, carte calculée une fois par taille

- files: `components/landing/ace/ace.tsx`, `components/landing/ace/ace.css`, `components/ui/liquid-glass.tsx`
- action: une case en grille superpose à la puce un fantôme invisible de la variante la plus longue (même structure que `FlipWords`) : la ligne prend la hauteur de la plus haute variante, la puce visible garde sa largeur à elle, centrée. `LiquidGlass` garde ses cartes par taille et réglages (8 au plus), ne recalcule plus une taille déjà vue, révoque les URL à l'éviction et au démontage.
- verify: sonde `beam.cjs` à 390 px : hauteur du héros constante sur 6 s ; profil : `generateDisplacementBlobUrl` absent après le premier tour.
- done: aucun décalage de la page au changement de mot, plus de `toBlob` en continu.

### 3. Boucles continues et calques

- files: `components/ui/background-gradient.tsx`, `components/landing/ace/ace.css`, `components/ui/sparkles.tsx`, `components/landing/ace/ace.tsx`
- action: `BackgroundGradient` : la nappe (400 % de la boîte) glisse en `transform` par une animation CSS, découpée par une enveloppe arrondie (le flou sur l'enveloppe du halo) ; même trajet et même durée que l'original ; arrêt en mouvement réduit. `SparklesCore` accepte `fpsLimit` (120 par défaut), le pied de page passe 30. Spotlight : état final posé en style, animation en `backwards` : le calque composité disparaît après l'entrée.
- verify: sonde `busy.cjs` (fil principal par section) et `hitch.cjs` (×1 et ×4), `layers.cjs` (surface des calques).
- done: fil principal quasi au repos page immobile ; moins d'images en retard à ×4 ; rendu inchangé à l'œil (captures avant/après).

## Hors périmètre

`TracingBeam` (ressorts qui se posent ~1,5 s après un défilement, coût seulement pendant le défilement) ; `will-change: transform` permanent des scènes stageshow (kit partagé) ; animations d'entrée du héros en `both`.
