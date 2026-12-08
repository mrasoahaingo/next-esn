---
phase: 15
status: passed
verified: 2026-12-08
---

# Phase 15 — vérification

| # | Critère | État | Preuve |
|---|---------|------|--------|
| 1 | Score calculé sur le barème, méthode dite | Vu en vrai | `computeRubricScore` testé ; branché dans `fetchAndAnalyze` ; rejeu sur 11 analyses réelles |
| 2 | Aucune citation hors du CV | Vu en vrai (aucun rejet à constater avec ce modèle) | `verifyEvidenceQuote` testé ; 7 rejets et 13 rétablissements sur 194 citations réelles |
| 3 | Mentionné contre pratiqué | Vu en vrai | `judgeCriterion`, `findPractisedPassage` testés |
| 4 | CV retravaillé conforme, écarts affichés | Vu en vrai (remise d'origine non exercée) | `enforceTailoredCvIntegrity` testé ; détection confirmée sur des CV retravaillés réels |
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

## Dans la vraie page (2026-12-08, nuit)

Les 22 tâches de la base de dev sont sur `openai/gpt-6-luna` (effet de la migration `20261124162405_llm_models_gpt6_luna.sql`, appliqué à la main sur les données). Une mission de démonstration (« Développeur back-end senior Node.js », Mutuelle Arvane, `abbd47e2`) a été créée dans l'organisation Himeo par `POST /api/missions` avec la session de l'utilisateur ; son analyse a produit 13 points clés, dont 2 éliminatoires, poids sommant à 1. Un positionnement du candidat de démonstration (`471d6980`) a été créé par `POST /api/positioning` et analysé par le workflow.

- Analyse réelle : `rubric.method = rubric`, score calculé 69, estimation du modèle 67, décision « à vérifier » (les deux éliminatoires sans trace dans le CV), fiabilité plafonnée à moyenne.
- Le Registre s'affiche dans la page, thème Nuit compris : somme dessinée, éliminatoires, 13 lignes, nuance « Mentionné, sans expérience qui le montre : moitié des points » sur un critère.
- Correction d'un verdict : enregistrée par `PATCH /api/positioning/[id]` (`recruiterVerdict: proven`), conservée après rechargement, puis retirée par « Revenir à l'analyse ».
- Constat hors périmètre : pendant l'analyse le statut reste `draft` en dev, parce que la colonne `positionings.workflow_started_at` manque et fait échouer la prise du run.

## Génération du CV retravaillé en vrai (2026-12-08, nuit)

Lancée par le bouton « Générer le CV » de l'étape 3, sur le positionnement de démonstration `471d6980` (24 s, `openai/gpt-6-luna`).

- CV enregistré : 5 expériences sur 5, 48 lignes de mission sur 48, 64 technologies sur 64, **aucun écart** avec le CV d'origine, 36 passages en gras.
- L'écran dit « Même texte que le CV d'origine, 36 passages mis en gras. » ; modifier le titre dans le formulaire le fait passer à « 1 écart avec le CV d'origine (Titre) », en couleur d'avertissement, et le remettre le fait revenir.
- Le journal du serveur ne porte pas l'avertissement de remise d'origine : le modèle n'avait rien réécrit. **La remise d'origine par le code n'a donc pas été exercée en vrai** ; elle n'est couverte que par ses tests.

## Barème des points (2026-12-08, fin de journée)

Traité, voir 15-CONTEXT D-20 à D-23. Vérifié en vrai sur le positionnement de démonstration, par « Relancer l'analyse » : trois jugements, score 68 (estimation du modèle 74), quatre critères aux jugements partagés, dont Node.js et TypeScript à 14,7 sur 22 (« partiel, partiel, prouvé ») ; le Registre affiche la mention.

## Niveau d'expertise attendu (2026-12-08, nuit)

Traité, voir 15-CONTEXT D-24 à D-27. Vérifié en vrai sur le positionnement de démonstration : ligne « Niveau attendu : senior » en tête du Registre, jugée « À confirmer » sans effet sur le score (72) ; posée à « Non atteint » par le recruteur, le score passe à 39 (« Total 72 / 100, plafonné à 39 par le niveau »), la décision à « Écarté par le recruteur » ; « Revenir à l'analyse » rétablit 72.

## Reste ouvert

1. La variation entre deux analyses est réduite, pas supprimée.
2. Le modèle dit presque toujours le niveau « à confirmer », même pour des profils seniors : la décision « sous réserve » est fréquente, et le plafond n'a joué en vrai que sur correction du recruteur.

## Tests

- `npx vitest run` : 513 passent.
