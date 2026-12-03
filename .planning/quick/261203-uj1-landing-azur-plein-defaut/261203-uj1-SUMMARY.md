---
phase: quick
plan: 261203-uj1
status: complete
date: 2026-12-03
---

# Quick 261203-uj1 — « Azur plein » devient le thème par défaut

Décision de l'utilisateur après 261203-t14 : azur plein, page gris-beige clair, bleu très sombre en secondaire (référence Behance Roomify).

## Fait

- `app/landing.css` : bloc de jetons `.eg` remplacé par la base claire gris-beige (teinte 85) ; `--color-hero` (azur du héros) et `--color-night` / `--color-night-2` (bleu nuit) ajoutés ; héros sur `--color-hero`, décor en blanc translucide, `::after` sans fondu (bord net) ; scope « texte du héros + nav non flottante » en blanc (bouton principal inversé) ; scope bleu nuit sur `.eg-trust` (bloc arrondi en retrait de la page, rayon ×1,5 au bureau), `.eg-glass--azur` (final) et `.eg-tile--levels` ; vitre d'authentification blanche ; bloc d'exploration supprimé ; en-tête r20.
- `components/landing/bento/bento.css` : la tuile des niveaux prend le fond nuit.
- `app/page.tsx`, `components/landing/landing.tsx` : commutateur `?theme=` retiré.
- `components/auth/auth-screen.tsx` : palette Clerk en sRGB clair.
- `app/opengraph-image.tsx` : carte de partage azur (texte blanc), photo sur fond nuit.
- `DESIGN.md` : direction, jetons du frontmatter, historique (6), note r20 dans « Couleurs ».

## Vérifié

- `tsc --noEmit`, ESLint : OK.
- Chrome, bureau 1481 px : héros, bento (tuile nuit), fiabilité (bloc nuit arrondi), final, `/sign-in`, 404, `/opengraph-image` (captures dans `captures/`).
- Contraste (couleur calculée sur fond opaque le plus proche) : h1 6.38, lead/kicker 5.83, bouton principal 7.25, bouton discret 5.17, bento 8.2–9.0, bande 16.9, FAQ 14.8, pied 16.2.
- Non vérifié : téléphone (viewport Chrome non redimensionnable dans Orca) ; `/sign-up` non capturé (même composant que `/sign-in`).

## Suite r21 (même jour) — `/impeccable`, retour utilisateur « ça ne rend pas bien, le scroll n'est pas fluide »

Diagnostic : sur un aplat azur, le héros à 100svh laissait ~400 px de vide sous la fenêtre (grille au sol + aurore en guise de meuble) ; les deux bandes de flou (`backdrop-filter`) pleine largeur du bas, le sol en `rotateX` masqué et l'aurore animée en continu étaient trois couches composées de la taille du héros, re-floutées à chaque frame ; les strips de la pile laissaient dépasser un titre rogné derrière la carte du CV ; `overscroll-behavior: contain` sur la fenêtre pouvait retenir le défilement de la page quand elle était défilable.

Fait : héros `height: auto` au bureau, la scène stageshow passe en `position: relative` pour donner sa hauteur au cadre (`hero-stage.css`), cadre `grid-template-rows: auto` ; sol, aurore animée, `eg-enter-photo` et `.eg-hero__haze` supprimés (CSS + markup), lumière fixe + trame de points à la place ; strips de la pile en `color: transparent` ; `overscroll-behavior` retiré.

Mesuré (Chrome 1800 × 987, défilement programmé sur 5 s) : avant 480 frames à 8,3 ms p50 / 16,6 max, après 8,3 ms p50 / 9,4 max, 0 frame > 33 ms ; `backdrop-filter` restants : la pilule de nav (+ 2 overlays de dev Next). Héros 834 px (fenêtre 602 + satellites), démo intacte (satellites, 2/3 relus).

## Suite r22 (même jour) — retour « le scroll accroche encore sur le trackpad, la couleur est fade, les ombres dégueulasses, les bordures pas classe »

- Défilement : il restait deux `backdrop-filter` de la taille d'un panneau (fenêtre de suivi sur la photo, 596 × 602 ; panneau `--blur`, 623 × 419), les panneaux givrés de « Bientôt », un reflet `animation-timeline: view()` sur chaque panneau et des ombres de 96 px de flou à rastériser. Tout est retiré : il ne reste que la pilule de nav (flou) et le rail de la visite (timeline, transform).
- Couleur : le grain blanc (SVG) et le halo blanc délavaient l'azur ; le héros est maintenant un dégradé oklch 52 % → 45 % (chroma 0.23), la lumière derrière la fenêtre est un azur plus clair, la page passe d'un beige à un gris chaud plus propre (97,2 %), les cartes en blanc pur, le bleu nuit plus saturé (chroma 0.06).
- Ombres et bordures : `.eg-glass` = filet 1 px + ombre de contact (1 px) + ombre courte (16/40 px) ; dans le héros, filet blanc et ombre d'azur profond ; tuiles du bento = filet 1 px + ombre de contact (plus de double filet inséré) ; satellites et bloc final sur le même modèle ; lignes spéculaires et reflets retirés.
- Contraste sur le haut du dégradé : h1 5.75, lead 5.25, nav 5.25, bouton discret 4.59.
