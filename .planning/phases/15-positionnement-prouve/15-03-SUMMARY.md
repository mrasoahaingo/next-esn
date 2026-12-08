---
phase: 15
plan: 03
status: complete
commits: [7bac84b, 2dfa5ff, 06f0fbb]
---

# 15-03 — Affichage minimal : résumé

## Livré

- `SkillPoint` : « Citation du CV », « Citation du CV, rétablie », « Citation introuvable dans le CV » ; nature de la preuve à côté de la catégorie (« Pratiqué, 5 ans 10 mois », « Mentionné, sans expérience qui le montre », « Formation », « Confirmé par le recruteur ») ; origine de la citation à côté du nom du fichier.
- Panneau « Score » : une ligne de méthode (« Calculé sur le barème de la mission : 7 critères sur 10 avec une preuve retrouvée dans le CV. » ou « Estimé par le modèle : … ») et la décision sur les éliminatoires.
- Étape 3 : l'en-tête « CV retravaillé » dit « Même texte que le CV d'origine, 14 passages mis en gras. » ou liste les écarts, recalculés à chaque retouche.

## Vérifié

- Tests des libellés et tests de rendu de `SkillPoint` (87 tests sous `app/(app)/review`) ; types ; lint.
- À l'écran (navigateur Orca, session Himeo) : la page du positionnement de démonstration s'affiche sans erreur avec une analyse antérieure à la phase.

## Non vérifié

- Les trois nouvelles lignes n'ont pas été vues à l'écran : l'organisation de la session n'a qu'un positionnement, sans barème ni CV retravaillé, et aucune nouvelle analyse n'a pu être produite (passerelle IA).
