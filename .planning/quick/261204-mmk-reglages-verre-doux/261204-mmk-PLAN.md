---
phase: quick
plan: 261204-mmk
type: execute
wave: 1
depends_on: [261204-mfq]
autonomous: true
requirements: [QUICK-261204-mmk]
---

# Quick 261204-mmk — La recette « Verre doux » sur les réglages et l'administration

Demande du 2026-12-04 : « Applique la même recette aux pages réglages et administration. »

## Tâches

1. Réglages (profil, organisation, équipe, technos de l'équipe) : `PageHeader` à la place de l'ancien en-tête, blocs en `Panel`, couleurs héritées (neon, violet, ambre) et textes sous 0,75 rem retirés.
2. Administration : chiffres clés en `KpiCard`, organisations en `Panel`, composants LLM sur les recettes (glass-card, modales sur popover, tailles de texte).
3. Confirmations de suppression : une variante `danger` de `Button` (le rouge était caché sous le dégradé azur). Contrôle visuel sur une page d'aperçu temporaire, DESIGN.md r39.
