# Phase 15 : Positionnement prouvé — cadrage

**Date :** 2026-12-08
**Origine :** lot 1 de la proposition faite après la recherche sur les irritants (web, Reddit et LinkedIn via Monid). L'utilisateur a validé le lot 1 (« ok pour le lot 1, cadre-le dans une phase GSD et enchaîne ») ; pas de séance de discussion séparée, les décisions ci-dessous viennent de la proposition validée et de la lecture du code.

## Ce que la recherche a montré

- Le client demande les exigences en face de l'expérience réelle (« match it with a list of requirements »), pas un score.
- Les mots-clés sans pratique sont le premier reproche (« a single touch point with a topic / did a Udemy course »).
- Le CV arrangé à l'insu du consultant est la plainte la plus forte côté consultants.
- Un score sans explication ne permet pas de justifier un rejet.

## Ce qui existe déjà (lu dans le code)

- Le barème de mission : `jobAnalysis.keyPoints` avec `id`, `requirementTier` (`hard_constraint`, `must_have`, `should_have`, `nice_to_have`), `importanceWeight`, `aspect`.
- La branche « compétences » de l'analyse rend déjà `skillMatches` avec `keyPointId`, `relevance` et `evidenceQuote` (ou `NO_EVIDENCE`), « lorsque pertinent ».
- Le score vient de la branche « synthèse » : un nombre libre de 0 à 100.
- Le prompt du CV retravaillé impose « ne rien modifier, uniquement mettre en gras » ; aucun code ne le vérifie.

## Décisions

- **D-01 — Pas de nouvel appel au modèle.** Le verdict par critère vient de la branche « compétences » existante. Un bloc de règles imposé côté code (comme `buildGenerateOutputRulesBlock`) rend obligatoire une entrée par point clé du barème, avec son `keyPointId`. Aucune migration de prompt.
- **D-02 — Les points demandent une preuve.** Une entrée dont la citation n'est retrouvée ni dans le CV ni dans les réponses du recruteur ne rapporte aucun point, même si le modèle la juge « strong ». Verdict affiché : « non prouvé ».
- **D-03 — Vérifier, puis réparer, puis rejeter.** Citation normalisée (casse, accents, espaces, guillemets, markdown) cherchée dans le corpus ; à défaut, remplacement par le passage du CV le plus proche s'il recouvre au moins 80 % des mots de la citation ; sinon rejet.
- **D-04 — Les compétences « déduites » ne sont pas des preuves.** Les entrées de `skills.*` marquées `source: 'inferred'` sont exclues du corpus : elles ne sont pas écrites dans le CV.
- **D-05 — Les réponses du recruteur comptent comme preuve**, à part entière (`recruiter`). Sans cela, l'affinage par questions ne pourrait plus faire bouger le score.
- **D-06 — Nature de la preuve, déduite de l'endroit où la citation est trouvée** : expérience → `practised` (avec la durée de l'expérience, calculée sur ses dates) ; liste de compétences, résumé, titre, points forts → `mentioned` ; formation → `training`.
- **D-07 — Barème des points.** Facteur = jugement (`strong` 1, `partial` 0,5) × nature (`practised` ou `recruiter` 1, `mentioned` ou `training` 0,5). Pour un critère d'aspect `constraints` ou `other`, la nature ne réduit rien (une localisation ou une langue ne se « pratique » pas dans une expérience).
- **D-08 — Poids.** Les `importanceWeight` des critères non éliminatoires, normalisés à 1 ; si l'un manque, poids par niveau pour tous (`must_have` 3, `should_have` 2, `nice_to_have` 1, niveau absent 2).
- **D-09 — Les éliminatoires ne donnent pas de points**, ils donnent la décision : `presentable` si tous sont prouvés, `to_check` sinon. Pas de verdict « écarté » dans ce lot : un CV muet sur un critère ne prouve pas que le critère n'est pas rempli.
- **D-10 — Repli honnête.** Sans barème (aucun critère pondérable), ou si plus de 40 % du poids n'a pas été évalué par le modèle, le score du modèle est gardé et l'analyse le dit (`method: 'model'`, avec la raison).
- **D-11 — La synthèse reçoit le score calculé** et ne le recalcule pas ; le code réécrit `matchScore` de toute façon. Le score proposé par le modèle est conservé à côté (`modelMatchScore`) pour l'audit.
- **D-12 — Fiabilité plafonnée par le code** : `medium` au plus si un critère est non prouvé, non évalué ou si un éliminatoire reste à vérifier ; `low` si la couverture est sous 60 %.
- **D-13 — CV retravaillé : le code remet le texte d'origine** dans tout champ dont le texte, hors `**`, diffère du CV source (structure différente → tableau d'origine). `personalInfo.yearsOfExperience` est exclu (valeur calculée). Le compte des écarts n'est pas stocké : il se recalcule à l'affichage à partir des deux CV.
- **D-14 — Affichage minimal**, sans nouvel écran : une ligne de méthode sous le score, l'état et la nature de la citation sur chaque point, une ligne d'intégrité à l'étape « CV retravaillé ». L'écran « Registre » est le lot 2.
- **D-15 — Tous les nouveaux champs sont optionnels** : les analyses déjà enregistrées se lisent sans changement, la landing (qui réutilise `SkillPoint`) aussi.

## Hors périmètre

- L'écran « Registre » et la correction des verdicts par le recruteur (lot 2).
- La fiche de synthèse client, l'indicateur de solidité du barème, le barème modifiable (lot 3).
- Le lien de validation par le consultant.
- Toute migration de base ou de prompt.

## Points ouverts, assumés

- Les seuils (80 % de recouvrement, 40 % de poids non évalué, facteur 0,5 pour « mentionné ») sont des choix de départ, nommés en constantes ; ils n'ont pas été calibrés sur des analyses réelles.
- Les scores vont baisser sur les positionnements où le modèle affirmait sans citer : c'est l'effet voulu, mais il sera visible des utilisateurs à la prochaine réanalyse.
