# Phase 18 : Barème solide et corrigeable — cadrage

**Date :** 2026-12-08
**Origine :** second chantier du lot 3 (« passe au lot 3 »), après la fiche de synthèse client (phase 17). Pas de séance de discussion séparée : les décisions viennent de la proposition validée, de la lecture du code et d'un relevé des 13 missions analysées de la base de dev (lecture seule).

## Ce que le relevé a montré

- Les barèmes sont réguliers : chaque critère a une exigence (`valueSought`) et un poids, les poids font 1. Chercher des champs vides ne dit donc rien.
- Les critères reprennent tous des mots de la fiche : « critère déduit, non écrit » n'est pas un signal non plus.
- Ce qui varie vraiment : 11 missions sur 13 n'ont **aucun critère bloquant** ; le niveau attendu manque sur 3 ; un critère pèse jusqu'à 30 % ; une part du poids va à des critères qui se prouvent mal par une citation de CV (savoir-être, preuve « transférable ») ; une mission ancienne n'a aucun critère pondéré ; les fiches font de 140 à 1 100 mots.
- L'analyse de mission pose toujours 3 à 5 questions pour le client (`openQuestions`), affichées en bas du panneau « Synthèse », sans moyen de les envoyer.
- `recruiterCalibrationQuestions` mélange des questions pour le client et des questions pour le candidat.

## Décisions

- **D-01 — La solidité se calcule, sans appel au modèle**, sur l'analyse de mission et la longueur de la fiche. Trois états : « solide », « à consolider », « trop pauvre ».
- **D-02 — Signaux lourds (un seul suffit pour « trop pauvre »)** : aucun critère pondéré ; moins de 5 critères pondérés ; fiche de moins de 80 mots.
- **D-03 — Signaux légers (deux pour « à consolider »)** : aucun critère bloquant ; niveau attendu non précisé ; un critère pèse 40 % ou plus ; 30 % du poids ou plus sur des critères qui se prouvent mal sur un CV (aspect `soft_skills` ou preuve attendue `transferable_proven`). Un seul signal léger s'affiche comme remarque, l'état reste « solide ».
- **D-04 — Chaque signal dit quoi faire** : poser une question au client, ou ajuster le barème.
- **D-05 — Le message au client reprend les questions que les constats appellent, puis `openQuestions`.** Les questions de calibrage restent où elles sont : certaines s'adressent au candidat.
- **D-06 — Le recruteur ajuste le niveau d'exigence et le poids** de chaque critère, pas son libellé ni la liste : un critère ajouté n'aurait aucun jugement, et un libellé changé ne correspondrait plus aux citations.
- **D-07 — Les poids se saisissent en points sur 100**, librement ; le total s'affiche et il est ramené à 100 à l'enregistrement (règle de trois). Pas de recalcul des autres lignes pendant la saisie.
- **D-08 — Enregistrer recalcule les positionnements de la mission, sans appel au modèle** : les verdicts, les citations et les corrections du recruteur sont gardés, seuls les poids et les niveaux d'exigence changent. Un critère qui devient bloquant ne donne plus de points ; un bloquant qui devient pondéré compte avec le verdict déjà posé.
- **D-09 — Un critère sans jugement reste « non évalué »** (cas d'un point de contexte auquel on donne un niveau d'exigence) : il baisse la couverture, et sous 60 % le score du modèle reprend la main, comme à l'analyse.
- **D-10 — L'ajustement est marqué dans l'analyse de mission** (`rubricAdjustedAt`). Réanalyser la fiche refait le barème : l'ajustement est perdu, et l'écran le dit avant.
- **D-11 — Aucune migration.** Tout tient dans `missions.job_analysis` et `positionings.analysis`.

## Hors périmètre

- Ajouter, supprimer ou reformuler un critère.
- Modifier le niveau attendu (bande, années).
- Historique des ajustements du barème.
- Envoi du message au client depuis l'application (le message se copie).
