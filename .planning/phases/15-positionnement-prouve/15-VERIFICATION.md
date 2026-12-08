---
phase: 15
status: human_needed
verified: 2026-12-08
---

# Phase 15 — vérification

| # | Critère | État | Preuve |
|---|---------|------|--------|
| 1 | Score calculé sur le barème, méthode dite | Fait, non vu en vrai | `computeRubricScore` testé ; branché dans `fetchAndAnalyze` ; rejeu sur 11 analyses réelles |
| 2 | Aucune citation hors du CV | Fait, non vu en vrai | `verifyEvidenceQuote` testé ; 7 rejets et 13 rétablissements sur 194 citations réelles |
| 3 | Mentionné contre pratiqué | Fait, non vu en vrai | `judgeCriterion`, `findPractisedPassage` testés |
| 4 | CV retravaillé conforme, écarts affichés | Fait, non vu en vrai | `enforceTailoredCvIntegrity` testé ; détection confirmée sur des CV retravaillés réels |
| 5 | Pas de régression sans barème | Fait | Repli `model` testé ; 39 analyses réelles sur 50 gardent leur score ; page de démonstration vue à l'écran |

## Reste à faire par un humain

1. Rétablir les appels au modèle en dev (la passerelle refuse `google/gemini-3-flash` pour la région d'inférence demandée), puis relancer une analyse sur une mission à barème pondéré et une génération de CV.
2. Regarder à l'écran : la ligne de méthode sous le score, la nature de la preuve sur chaque point, la ligne d'intégrité à l'étape 3.
3. Juger les seuils sur ces vraies sorties (80 % de recouvrement, moitié des points pour une mention, 20 points d'écart).

## Tests

- `npx vitest run` : 471 passent, 1 échoue (`lib/config/app-routes.test.ts`, à cause de la route du prototype `app/prototypes/lecture-matching`, non commitée et hors phase).
