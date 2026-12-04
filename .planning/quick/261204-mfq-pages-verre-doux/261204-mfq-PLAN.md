---
phase: quick
plan: 261204-mfq
type: execute
wave: 1
depends_on: [261204-lof]
autonomous: true
requirements: [QUICK-261204-mfq]
---

# Quick 261204-mfq — La recette « Verre doux » sur CVs, missions et positionnement

Demande du 2026-12-04 : « Applique la même recette aux pages CVs, missions et positionnement. » Les briques de r37 (glass-card, pilules, bg-field, toile) sont déjà là ; il reste les surfaces posées à la main dans ces écrans.

## Tâches

1. Retirer les fonds opaques des pages (`bg-shell`), passer alertes, barres d'outils, champs simulés, éditeurs, pastilles, citation, aperçu PDF et dialogues sur les recettes ; remplacer les `bg-background` qui voulaient dire « blanc ».
2. Retirer les restes violets et ambre et les textes sous 0,75 rem (import de fiche de poste, info-bulle des modèles) ; primitives onglets, interrupteur, info-bulle de graphique, Sheet.
3. Contrôle visuel sur une page d'aperçu temporaire (clair, sombre), DESIGN.md r38.
