# Phase 17 : Fiche de synthèse client — cadrage

**Date :** 2026-12-08
**Origine :** lot 3 de la proposition du 2026-12-08, premier des deux chantiers (le second, la solidité du barème et sa correction, fera la phase 18). L'utilisateur a levé la contrainte « fiabilisation seulement » en demandant le lot 3.

## Ce que la recherche a montré

- Le client veut les exigences en face de l'expérience réelle : « Give me a "this is my top skills / technologies with actual work experience" and match it with a list of requirements. »
- Il lit peu : « You only need a few bullets. »
- Il se méfie du dossier de compétences : « un CV réécrit par l'ESN, utile mais optimisé ».

## Ce que la phase fait

Un positionnement dont le score est calculé sur le barème peut produire une fiche d'une page, en PDF, à joindre au CV : pour chaque critère de la mission, ce que le CV montre, avec la citation, et ce qui reste à confirmer.

## Décisions

- **D-01 — Aucun appel au modèle.** La fiche se construit, en code, à partir de l'analyse enregistrée (barème calculé, citations vérifiées, corrections du recruteur). Rien n'y est rédigé par l'IA au moment de l'export : elle ne peut rien inventer.
- **D-02 — Pas de score ni de points.** Le client reçoit des statuts par critère (« Montré », « En partie », « Mentionné », « À confirmer », « Non montré »), pas un chiffre à discuter.
- **D-03 — Tout le barème y figure, y compris ce qui manque.** Pas de ligne masquable dans cette version : c'est ce qui distingue la fiche d'un dossier « optimisé ».
- **D-04 — Les statuts suivent les corrections du recruteur.** Un critère confirmé par lui sans citation du CV porte « Confirmé par le recruteur » à la place de la citation.
- **D-05 — « En bref » en quatre lignes au plus**, tirées des statuts : points forts, montré en partie, à confirmer, non montré ; les critères les plus lourds d'abord.
- **D-06 — Le gabarit de l'organisation** (logo, couleurs, nom) habille la fiche, comme le CV ; le nom du candidat suit le réglage `showCandidateName` (sinon ses initiales).
- **D-07 — Une route qui rend le PDF**, `GET /api/positioning/[id]/match-sheet`, sans stockage : la fiche se régénère à la demande à partir de l'analyse du moment.
- **D-08 — Un seul point d'entrée à l'écran** : un bouton « Fiche client » dans l'en-tête du Registre.

## Hors périmètre

- Envoi par e-mail, lien de partage, signature.
- Choix des lignes à montrer, texte libre du recruteur.
- Les positionnements sans barème calculé (la route répond que la fiche n'est pas disponible).
