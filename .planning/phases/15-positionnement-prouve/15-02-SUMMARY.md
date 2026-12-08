---
phase: 15
plan: 02
status: complete
commits: [4bd3307, d175978, 3f104b5, 7fa4cb4]
---

# 15-02 — Branchement dans les workflows : résumé

## Livré

- `lib/services/positioning.service.ts` : `buildSkillMatchesRubricRulesBlock` (une entrée par point clé, citation recopiée mot pour mot) ajouté au message de l'analyse quand la mission a un barème ; `buildComputedScoreSynthesisBlock` donne le score calculé à la synthèse.
- `workflows/positioning-analyze.ts` : après les quatre branches, citations vérifiées, barème calculé, instantané émis ; en méthode `rubric`, `matchScore` vient du code, le score du modèle va dans `modelMatchScore`, la fiabilité est plafonnée et la note complétée.
- `workflows/positioning-generate.ts` : `finalizeTailoredCv` remet le texte d'origine dans tout champ réécrit ; un avertissement en console liste les champs (jamais le contenu).

## Vérifié

- Types, lint, 80 tests des services.
- **Rejeu en lecture seule sur 50 analyses de la base de dev** (aucune écriture) :
  - 11 analyses ont un barème pondéré et des entrées rattachées : le score calculé y est à 3 à 16 points du score du modèle dans 9 cas (93 → 83, 88 → 85, 59 → 60, 58 → 63) ; deux écarts plus grands (82 → 64, 15 → 35).
  - Citations : 174 retrouvées, 13 rétablies, 7 rejetées.
  - 35 analyses sans barème pondéré et 4 où le modèle n'a pas rattaché ses entrées gardent le score du modèle.
- Rejeu du contrôle d'intégrité sur les CV retravaillés existants : il détecte des titres réécrits, des listes de missions raccourcies (13 → 7), des coordonnées inventées (« inconnu@exemple.com ») sur des CV générés avant la règle « gras seulement ».

## Non vérifié

- **Aucun vrai passage par le modèle.** L'essai sur le positionnement de démonstration a échoué avant mon code : la passerelle IA refuse le modèle de la branche « questions » (« No provider for google/gemini-3-flash supports the requested inference region »). L'effet des nouvelles consignes sur ce que le modèle cite reste à constater.
- L'essai a laissé une entrée de plus dans l'historique du positionnement de démonstration ; son analyse, son statut et son erreur ont été remis comme avant.

## Constats hors périmètre

- La colonne `positionings.workflow_started_at` manque dans la base de dev (`PGRST204` à la prise du run) : une migration n'y est pas appliquée.
- Le niveau d'expertise attendu ne pèse plus sur le score calculé (voir 15-CONTEXT, points ouverts).
