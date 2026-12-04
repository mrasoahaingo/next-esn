---
phase: quick
plan: 261204-pej
type: execute
wave: 1
depends_on: [261204-p92]
autonomous: true
requirements: [QUICK-261204-pej]
---

# Quick 261204-pej — Des aperçus de la landing fidèles à l'app

Demande du 2026-12-04 : « fait en sorte que tous les aperçus de l'app se rapprochent le plus possible de l'existant (au moins les éléments de l'ui) ».

Décisions de l'utilisateur (2026-12-04) :
- **Héros réécrit fidèle** : plus de « Valider / Écarter » ; le curseur ouvre une citation, le stepper « Analyse du matching · E-mails · CV retravaillé » et le bouton contextuel réel (« Rédiger les e-mails ») portent l'histoire.
- **Vrais composants de l'app** dans les aperçus (`StatusBadge`, `ScoreGauge`, `ScoreValue`, `Button`, `Panel*`, `StepDot`, `InitialsAvatar`, `Badge`…), pas une recopie CSS.
- **Quatre agents Orca**, un worktree par lot, fichiers disjoints ; relecture des diffs avant fusion.

Écarts détaillés : `261204-pej-AUDIT.md`.

## Lots

| Lot | Aperçus | Fichiers possédés |
|---|---|---|
| A | Héros + fenêtre de suivi | `components/landing/hero-review.tsx`, `components/landing/hero/*`, `components/landing/status-window.tsx`, `app/landing.css`, composants de l'app à adapter (prop contrôlée de `SkillPoint`, props transmises par `PanelHeader`) sans changer leur comportement dans l'app |
| C | Bento « Produit » | `components/landing/bento/*` |
| D | Visite (extract, mission, ranking, email) + « Bientôt » | `components/landing/stage/*` |
| E | Rôles et suppression (« Vos données ») | `components/landing/ace/*` (blocs `RolesPeek`, `DeletePeek`, `.eg-peek*` seulement) |

## Critère de fin
Chaque aperçu reprend les libellés, pastilles, boutons, score et mise en page de l'écran réel qu'il imite ; aucune action inventée ; tsc, ESLint et vitest propres ; contrôle visuel à 1440 px et 375 px ; animations fonctionnelles (et poster sans mouvement).
