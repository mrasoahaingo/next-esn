---
phase: 15
plan: 01
status: complete
commits: [721b8de, eed3488, 82fed52, 07682bd, 7fa4cb4]
---

# 15-01 — Fonctions pures et tests : résumé

## Livré

- `lib/schema.ts` : le schéma donné au modèle (`positioningSkillMatchLlmSchema`) est séparé du schéma enregistré (`positioningSkillMatchSchema`, avec `evidenceStatus`, `evidenceKind`, `evidenceOrigin`, `evidenceMonths`) ; `rubric` et `modelMatchScore` sur l'analyse. Tout est optionnel.
- `lib/services/positioning-evidence.ts` : corpus du CV et des réponses du recruteur, `verifyEvidenceQuote` (retrouvée, rétablie, rejetée), `annotateSkillMatchesEvidence`, `findPractisedPassage`.
- `lib/services/positioning-rubric-score.ts` : `computeRubricScore`, `capConfidence`, `rubricConfidenceNote`, `scoreDivergence`.
- `lib/services/tailored-cv-integrity.ts` : `enforceTailoredCvIntegrity`, `summarizeTailoredCvIntegrity`.
- `lib/utils/cv-experience-time.ts` : `experienceDurationMonths`.

## Vérifié

- 41 tests sur les trois modules, tous passent ; `npx tsc --noEmit` sans erreur ; lint propre sur les fichiers touchés.

## Écarts au plan

- Calibrage ajouté après un rejeu sur des analyses réelles (voir 15-02-SUMMARY) : citations en syntaxe JSON, en-têtes d'expérience, technologie rattachée à l'expérience qui la nomme, points clés sans niveau ni poids ignorés, écart avec le score du modèle.
