---
phase: quick
plan: 261207-roq
status: complete
date: 2026-12-07
commits: [5a2c4bb, 14fa1a8, bf7a559, 5133ec9, 5acfa63]
---

# Quick 261207-roq — Défilement fluide de la landing : résumé

Demande : « when I scroll the landing page it lags a lot ». Diagnostic mesuré (Chrome 145, M2 Pro, GPU Metal), correctifs à la cause, avant/après sur les mêmes sondes.

## Ce qui a été corrigé

| # | Cause mesurée | Correctif | Fichiers |
|---|---|---|---|
| 1 | `.eg-hero__window` défilait (704 px sur 977) : les 2 premiers crans de molette au-dessus de la fenêtre la faisaient défiler, la page restait sur place ; au trackpad, tout le geste y restait accroché | `overflow-y: hidden` ; la scène garde `scrollBy`/`scrollTo` | `app/landing.css` |
| 2 | `FlipWords` change la taille de la puce toutes les 2,8 s : `LiquidGlass` recalculait sa carte pixel par pixel + `toBlob` à chaque mot, sans fin ; à 390 px le héros passait de 1118 à 1098 px et toute la page dessous sautait | Fantôme invisible de la variante la plus longue dans la même case de grille (`FlipWordsGhost`) ; cache des cartes par taille (8 au plus) | `ace.tsx`, `ace.css`, `flip-words.tsx`, `liquid-glass.tsx` |
| 3 | `BackgroundGradient` : motion animait `background-position` de deux nappes (dont une `blur-xl`) sans fin, hors écran compris | Nappe de 400 % qui glisse en `transform` (animation CSS), découpée par une enveloppe arrondie ; arrêt en mouvement réduit | `background-gradient.tsx`, `ace.css` |
| 4 | Étincelles du pied de page redessinées à 120 i/s | `fpsLimit` (30 au pied de page) | `sparkles.tsx`, `ace.tsx` |
| 5 | Projecteur : animation `forwards` restée active, calque composité de 2419 × 4796 px (flou SVG σ 151) | État final en style, entrée en `backwards` | `ace.css` |
| 6 | Trouvé en vérifiant : les 5 tuiles `GlowingEffect` écoutaient défilement et pointeur de toute la page et alternaient `getBoundingClientRect` / écriture de `--active` à chaque événement (layout forcé à chaque image de défilement, ~93 lectures/s à la molette) ; `TourProgress` lisait 4 rects par image partout | Écoute seulement près de l'écran (IntersectionObserver), `--active` écrit seulement s'il change, défilement ignoré sans pointeur ; `TourProgress` idem | `glowing-effect.tsx`, `tour-progress.tsx` |

Régression introduite puis corrigée (5acfa63) : `cn()` passe par tailwind-merge, qui effaçait `bg-grad__drift` (pris pour un utilitaire `bg-*`) ; le halo avait disparu. Classes renommées `gradient-drift` / `gradient-clip`.

## Mesures (sondes dans le scratchpad de la session, `perf/*.cjs`)

- Geste : 1er cran de molette au-dessus de la fenêtre du héros → page à 0 px avant, 60 px après.
- 390 px, page immobile 6 s : hauteur du héros 1118 ↔ 1098 px avant, 1118 px constants après ; corrections de défilement (scroll anchoring) 1 → 0.
- Lectures forcées pendant un défilement molette (headless Metal) : `GlowingEffect` 93/s → 0, `TourProgress` 74/s → 28/s (seulement la visite à l'écran).
- Images en retard (> 25 ms) sur deux passes, dev : CPU ×1 10 → 4 ; production : CPU ×1 12 → 7.
- CPU ×4 : différence dans le bruit (même configuration : 256 puis 367 images en retard d'un essai à l'autre) ; prod ×4 bureau 556 → 482, téléphone 603 → 701, sans tendance fiable.

## Ce qui reste (non traité, décision à prendre)

- **Le coût des scènes elles-mêmes** : page immobile, en production, le fil principal reste occupé 16 à 28 % sur M2 Pro (style, layout, peinture, ~85 calques) tant qu'une scène stageshow joue à l'écran ; sur une machine 4× plus lente, c'est l'essentiel des images en retard. Pistes : scènes jouées une fois au lieu de boucler, moins de scènes animées à la fois, `will-change: transform` permanent du kit stageshow (calques).
- Glint de la pilule primaire (`@property --glint-angle`, infini) : un recalcul de style par image, même héros hors écran.
- `TracingBeam` : `useScroll` de motion relit la chaîne `offsetParent` à chaque défilement.
- Bug préexistant vu en passant : `ace.css` est chargée avant `landing.css`, donc `.eg-hero__kicker--ace` (`margin: 0`, `background: none`) perd ; la pilule blanche flotte dans le verre avec une bande vide de 1,25rem dessous.
- Erreur TypeScript préexistante, hors périmètre : `lib/utils/cv-sanitize.ts:155`.

## Écarts de procédure

- `gsd-sdk` absent : initialisation par `.claude/get-shit-done/bin/gsd-tools.cjs init quick`.
- Plan et exécution faits en ligne, sans sous-agents planner/executor : diagnostic déjà mesuré, et les agents qui écrivent passent par Orca (consigne globale).
