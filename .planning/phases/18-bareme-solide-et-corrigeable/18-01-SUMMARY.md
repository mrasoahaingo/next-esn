---
phase: 18
plan: 01
status: complete
---

# 18-01 — Solidité du barème, questions au client, barème ajustable : résumé

## Livré

- `lib/services/rubric-solidity.ts` : `assessRubricSolidity` (« solide », « à consolider », « trop pauvre », chaque constat avec ce qu'il y a à faire), `clientQuestions`, `buildClientQuestionsMessage`.
- `lib/services/rubric-adjustment.ts` : `applyRubricAdjustment` (niveaux d'exigence, points ramenés à 100), `rubricAdjustmentChanges`, et la saisie à l'écran (`initialRubricDraft`, `rubricDraftAdjustments`, `rubricDraftError`, `rubricDraftTotal`).
- `lib/services/positioning-rubric-score.ts` : `rubricWeights`, `reweightRubric` (un barème déjà jugé recalculé sur de nouveaux poids), `applyRubricToAnalysis`.
- `lib/schema.ts` : `rubricAdjustedAt` dans l'analyse de mission.
- `app/api/missions/[id]/key-points/route.ts` : `PATCH`, par organisation ; met à jour le barème puis recalcule les positionnements de la mission.
- Page mission, panneau « Points clés et barème » : bandeau de solidité, « Copier le message au client », mode « Ajuster le barème » (niveau d'exigence et points par critère, total affiché).
- Positionnement : la solidité du barème rappelée entre le score et le Registre quand elle n'est pas « solide », avec le lien vers la mission et le message au client.

## Vérifié

- 40 tests nouveaux (solidité, ajustement, recalcul, date d'ajustement) ; 562 tests au total ; types ; lint des fichiers touchés.
- Indicateur relevé sur les 13 missions de la base de dev : 1 « trop pauvre » (ancien barème sans poids), 5 « à consolider », 7 « solide » dont 6 avec une remarque (aucun critère bloquant).
- Dans la session de l'utilisateur, sur la mission de démonstration `abbd47e2` : Node.js passé de 22 à 40 points et « Architecture microservices » passé en « Bloquant » depuis l'écran ; total affiché « 104 points, ramenés à 100 » ; message « 1 positionnement recalculé, 1 score modifié » ; score du positionnement `471d6980` passé de 72 à 78, comme le calcul à la main ; le Registre montre le critère en éliminatoire.
- Les deux bloquants passés en pondéré et Node.js à 70 points, par la route : score 66, et le rappel « Barème à consolider » (aucun critère bloquant, un critère à 44 %) s'affiche dans le positionnement.
- Refus de la route : identifiant inconnu (409), niveau invalide et points hors bornes (400), barème sans critère pondéré (400), mission d'une autre organisation (404) ; un envoi sans changement répond « inchangé » sans rien écrire.
- « Copier le message au client » : le message est arrivé dans le presse-papiers.
- La mission de démonstration et son positionnement ont été remis dans leur état d'avant test (score 72, pas de marque d'ajustement).

## Ajouts après le premier test de l'utilisateur (2026-12-08)

- **Confirmation avant de refaire un barème ajusté** (`rubric-reanalysis-dialog.tsx`) : « Réanalyser la fiche » et l'enregistrement d'une fiche modifiée demandent l'accord quand `rubricAdjustedAt` est posé. Vérifié dans la page réelle sur les deux chemins, en gardant le barème à chaque fois : aucune analyse lancée, fiche non enregistrée, ajustement intact. Le chemin « confirmer » n'a pas été joué (il lance une vraie analyse).
- **Positionnements jugés sur un ancien barème** : après une réanalyse de la fiche, les identifiants des critères changent. Ces positionnements ne sont plus recalculés à l'ajustement (`rubricMatchesKeyPoints`), ils sont comptés et signalés dans le message d'enregistrement. Vu en vrai : la fiche de démonstration avait été réanalysée, l'ajustement a répondu « 0 recalculé, 1 sur un ancien barème » et le positionnement est resté à 72.

## Écarts au cadrage

- **D-05 élargie** : le message au client commence par les questions que les constats appellent (critères non négociables, niveau attendu, fiche à détailler), puis reprend `openQuestions`.
- **D-08 précisée** : un critère non touché garde la part du score qu'il avait vraiment, y compris quand elle venait des poids par défaut de son niveau ; seules les lignes changées sont envoyées.

## Non vérifié

- Une mission « trop pauvre » ou sans barème pondéré dans la page réelle (couvert par les tests).
- Un positionnement dont le score repasse au score du modèle après ajustement (couverture sous 60 %) dans la page réelle (couvert par les tests).
- Plusieurs positionnements recalculés d'un coup : la base de dev n'a qu'un positionnement à score calculé.
- L'affichage en thème clair et sur mobile.

## À savoir

- Réanalyser la fiche refait le barème : l'ajustement est perdu, après confirmation. Les positionnements déjà analysés gardent alors l'ancien barème jusqu'à leur propre réanalyse.
- Le recalcul ne touche ni à la note de fiabilité ni au résumé de l'analyse, écrits par le modèle avec l'ancien barème.
- La page mission dit « Bloquant, Indispensable, Important, Souhaitable » ; le Registre dit « Éliminatoire, Indispensable, Souhaité, Bonus ». Les deux vocabulaires existaient avant cette phase.
- Un avertissement d'hydratation dans la console (bouton « Créer » de la barre latérale) existait avant et ne vient pas de cette phase.
