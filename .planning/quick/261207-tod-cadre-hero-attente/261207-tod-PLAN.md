---
phase: quick
plan: 261207-tod
type: execute
wave: 1
depends_on: [261207-tc2]
autonomous: true
requirements: [QUICK-261207-tod]
---

# Quick 261207-tod — Cadre de l'aperçu du héros en place pendant le chargement

Demande du 2026-12-07 : « pour le temps de chargement de l'app dans le héros, on peut au moins mettre un placeholder ? genre le cadre blanc avec les 2 layers transparents derrière ».

## Tâche

- files: `components/landing/hero/hero-stage.css`
- action: à partir de 60rem, avec script et mouvement, ne plus masquer toute la scène (`.ss-fit`) en attendant `data-live`, mais seulement le contenu du cadre (`.eg-review > *` : barre et page de l'app), la carte de l'e-mail (`.eg-float`) et le curseur (`.ss-cursor`, en `visibility`, les fondus du kit restent). Le cadre blanc (`.eg-review`, verre et ombre) et la pile (`.eg-stack`, à partir de 64rem) sont peints dès la première peinture, à leur taille finale. Le contenu entre en fondu (0,45 s) à `data-live` ; repli à 3 s inchangé.
- verify: capture à ~150 ms après la première peinture (cadre et pile visibles, vides), capture après `data-live` (contenu là) ; sonde `reveal.cjs` ; aucun décalage de mise en page.
- done: plus de trou à la place de l'aperçu pendant le chargement.
