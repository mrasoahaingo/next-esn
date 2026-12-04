---
phase: quick
plan: 261204-qr0
status: complete
commit: c0e8e54
---

# Quick 261204-qr0 — Résumé

- **6bf0f88** : jetons clairs de l'app redéclarés sur `.eg` (`:root, .eg` dans `@layer base`) ; `color-scheme: light !important` sur `html:has(.eg)`. Essai écarté : `.dark:not(:has(.eg))` compile bien avec Tailwind seul, mais le serveur de dev (Turbopack) servait toujours `.dark` nu, même après redémarrage ; cause non trouvée.
- **3883b5b** : fenêtre du héros `min(72rem, 100%)` (1152 px à 1440 ; la nav fait 960) ; la carte de l'e-mail se pose sur le pied de la fenêtre, à droite, et chevauche le coin bas-droit à partir de 84rem.
- **c0e8e54** : palette tonale des statuts.
  - Clair : succès texte `47% 0.11 165`, vif `66% 0.15 160`, pastel `95.5% 0.04 165` ; attention `50% 0.12 55` / `74% 0.16 65` / `96% 0.045 75` ; destructif `50% 0.17 18` / `62% 0.2 20` / `95.5% 0.03 15`.
  - Sombre recalé sur les mêmes teintes.
  - Suivent : `StatusBadge`, `ScoreGauge`, barres de score, jetons `--color-ok/warn/err` de la landing, `--ss-*` des scènes. DESIGN.md annoté.

## Contrôles
- tsc 0, vitest 388/388, ESLint propre sur les fichiers touchés.
- Visuel sur :3100 avec `theme=dark` en localStorage : aperçus clairs ; héros à 1440 et 1100 px ; bento, classement, « Vos données » avec la nouvelle palette.
- Non contrôlé : l'app connectée (Clerk), en clair et en Nuit, avec la nouvelle palette.
- Le serveur de dev :3100 a été redémarré (même commande) pour vider un CSS périmé.
