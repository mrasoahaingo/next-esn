---
phase: quick
plan: 261204-qjc
type: execute
wave: 1
depends_on: [261204-pej]
autonomous: true
requirements: [QUICK-261204-qjc]
---

# Quick 261204-qjc — Tuile « Pondération du matching »

Demande du 2026-12-04 : « remplace-la par Pondération du matching » (la tuile « À votre charte » du bento, laissée ouverte par 261204-pej).

1. Remplacer BrandTile par WeightsTile : le panneau réel de app/settings/organization/page.tsx (Panel, Switch, Input), valeurs de lib/config/matching-weights.ts.
2. Grille et teinte de la tuile (bento.css), REHEARSAL.md du bento.
3. Contrôle visuel à 1440 et 375 px.
