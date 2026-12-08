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

## Passage par le vrai modèle (2026-12-08, soir)

**Cause de la panne.** Le garde-fou de `lib/ai.ts` impose l'inférence en zone UE sans conservation des données ; `google/gemini-3-flash` ne le permet pas, et toutes les tâches de la base de dev pointaient encore dessus. La migration `20261124162405_llm_models_gpt6_luna.sql`, qui bascule toutes les tâches sur `openai/gpt-6-luna`, n'y est pas appliquée. Les cinq tâches `positioning.analysis.*` ont été repointées à la main ; les autres (génération, extraction de CV, analyse de mission) pointent toujours sur le modèle refusé.

**Analyse réelle du positionnement de démonstration** (workflow complet, 10 s) : terminée, enregistrée, `rubric.method = model` (`no_rubric`). La mission de démonstration n'a ni fiche ni barème : l'écran dit « Estimé par le modèle : la mission n'a pas de barème pondéré. »

**Chemin du barème avec le vrai modèle, sans écriture** (branche « compétences » puis synthèse, prompts du workflow, trois positionnements à barème pondéré) :

| Positionnement | Entrées rattachées | Citations retrouvées | Preuves dans une expérience | Score calculé | Estimation de la synthèse | Ancien score |
|---|---|---|---|---|---|---|
| 54f6b3df | 13 / 13 | 13 / 13 | 12 | 86 | 89 | 93 |
| d8ac907b | 10 / 10 | 9 / 9 | 8 | 39 | 52 | 82 |
| c771a325 | 10 / 10 | 10 / 10 | 10 | 63 | 63 | 88 |

- Aucune citation rejetée ni rétablie, aucune en syntaxe JSON : `gpt-6-luna` recopie mot pour mot.
- **Les scores baissent surtout parce que ce modèle juge « partiel » là où l'ancien jugeait « fort »** (6 à 8 critères sur 10), et qu'un « partiel » vaut la moitié des points.
- **Le score calculé varie d'un passage à l'autre** : 85 puis 86, 49 puis 39, 55 puis 63 sur les mêmes entrées. Le calcul est exact, le jugement du modèle par critère ne l'est pas.
- Défaut trouvé et corrigé : la synthèse recopiait le score calculé, ce qui rendait le contrôle d'écart (D-19) inopérant. Elle garde maintenant sa propre estimation (`841f0c4`).

## Reste à faire par un humain

1. Voir le Registre dans la vraie page : il faut un positionnement sur une mission à barème pondéré dans une organisation à laquelle la session a accès (l'organisation de démonstration n'en a pas). La génération du CV retravaillé reste aussi à passer en vrai : sa tâche pointe toujours sur le modèle refusé.
2. Regarder à l'écran : la ligne de méthode sous le score, la nature de la preuve sur chaque point, la ligne d'intégrité à l'étape 3.
3. Juger les seuils sur ces vraies sorties (80 % de recouvrement, moitié des points pour une mention, 20 points d'écart).

## Tests

- `npx vitest run` : 471 passent, 1 échoue (`lib/config/app-routes.test.ts`, à cause de la route du prototype `app/prototypes/lecture-matching`, non commitée et hors phase).
