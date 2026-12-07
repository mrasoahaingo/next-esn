---
phase: quick
plan: 261207-uox
type: execute
wave: 1
depends_on: [261207-tod]
autonomous: true
requirements: [QUICK-261207-uox]
---

# Quick 261207-uox — Le bouton « Voir comment ça marche » prend l'effet de « Essayer sur vos CV »

Demande du 2026-12-07 : « change l'effet du bouton "voir comment ça marche" comme le bouton "Essayer sur vos CV" ».

## Tâche

- files: `components/landing/landing.tsx`, `app/landing.css`, `components/landing/ace/ace.tsx`
- action: « Voir comment ça marche » passe de `HeroQuiet` (MagneticButton : le bouton suit le pointeur) à `HoverBorderGradient` (reflet qui fait le tour du liseré, halo azur au survol ou au focus), comme la pilule primaire. Sur la pilule blanche, un reflet blanc ne se verrait pas : variante `eg-glint--quiet` qui teinte le reflet en azur (`--color-accent`, `--color-accent-wash`). `HeroQuiet` et l'import de `MagneticButton` sont retirés d'`ace.tsx` (plus d'usage ; le composant reste dans components/ui).
- verify: type-check, lint ; captures du héros (reflet visible sur les deux pilules, halo au survol) ; recalculs de style par seconde page immobile inchangés (les deux reflets tiennent dans le même recalcul par image).
- done: les deux boutons du héros ont le même effet.
