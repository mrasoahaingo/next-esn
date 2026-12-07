---
phase: quick
plan: 261207-tod
status: complete
date: 2026-12-07
commits: [8f15ae4]
---

# Quick 261207-tod — Cadre de l'aperçu du héros pendant le chargement : résumé

## Fait

`components/landing/hero/hero-stage.css` : à partir de 60rem, avec script et mouvement, l'attente de `data-live` ne masque plus toute la scène (`.ss-fit`) mais seulement le contenu du cadre (`.eg-review > *`), la carte de l'e-mail (`.eg-float`) et le curseur (`.ss-cursor`, en `visibility`). Le cadre blanc (`.eg-review` : verre et ombre) et la pile (deux barres derrière, à partir de 64rem) sont peints dès la première peinture ; le contenu entre en fondu de 0,45 s à l'hydratation. Repli à 3 s inchangé.

## Vérifié (dev, 1440×900)

- Capture à ~925 ms, avant `data-live` : cadre blanc et pile visibles, vides, à leur taille finale.
- Capture après `data-live` (~2,7 s en dev) : contenu en place.
- Aucun `layout-shift` enregistré pendant l'entrée.

## Vu en passant (préexistant, non traité)

Erreur d'hydratation intermittente en dev : les `id` générés par les info-bulles base-ui du stepper de `HeroReview` diffèrent entre serveur et client (« A tree hydrated but some attributes… didn't match »), d'où le badge « 1 Issue » de l'overlay Next. Mesurée sur 40 chargements : 10 avec le code d'avant 261207-tc2, 6 avec le code actuel : antérieure à ces tâches.

Diagnostic complet (même jour, sans changement de code) : l'écart naît au-dessus du layout racine. Une sonde `useId` posée en premier enfant de `<body>` diverge déjà (`_R_1lb_` côté serveur, `_R_lb_` côté client) ; tout ce qui est dessous, dont le stepper de `HeroReview`, hérite du décalage. Le HTML serveur est identique d'une requête à l'autre (20/20). En build de production, les mêmes sondes ne divergent jamais (0 sur 40 chargements) : c'est l'outillage de développement de Next 16.1.6 (overlay, HotReload), pas le code de l'app. Seul levier : une mise à jour de Next.
