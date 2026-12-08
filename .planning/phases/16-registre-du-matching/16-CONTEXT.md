# Phase 16 : Registre du matching — cadrage

**Date :** 2026-12-08
**Origine :** lot 2 de la proposition du 2026-12-08. L'utilisateur a choisi la variante « Registre » du prototype `app/prototypes/lecture-matching` (`keep registre`). La promotion suit le skill `/prototype` : la variante retenue entre dans le code, le prototype est supprimé.

## Ce que la phase fait

À l'étape 1 d'un positionnement dont le score est calculé sur le barème (phase 15, `analysis.rubric.method === 'rubric'`), l'écran montre le score comme une addition : un tableau des critères de la mission (exigence, preuve dans le CV, verdict, points), que le recruteur peut corriger.

## Décisions

- **D-01 — Seulement quand le barème a servi.** Sans `rubric` ou en méthode `model`, l'écran d'avant reste tel quel (Score, Compétences).
- **D-02 — Pleine largeur.** Le panneau « Score » et le tableau passent au-dessus de la grille 7/5 ; Fiche de poste, Expériences, Lacunes, Questions, Historique et « Lecture du matching » restent dessous.
- **D-03 — Trois positions pour le verdict**, comme dans le prototype : « Prouvé », « Partiel », « Absent » (« Satisfait », « À vérifier », « Non satisfait » pour un éliminatoire). La nuance de l'analyse (« mentionné », « citation introuvable », « non évalué ») s'écrit sous le sélecteur.
- **D-04 — La correction du recruteur s'enregistre dans l'analyse** (`rubric.criteria[].recruiterVerdict`), recalcule les points, le score et la décision dans le code, et réécrit `matchScore`. Pas de migration : l'analyse est un `jsonb` et la route `PATCH /api/positioning/[id]` l'accepte déjà.
- **D-05 — Un éliminatoire « Non satisfait » par le recruteur écarte le profil** (`decision: 'blocked'`). Seul le recruteur peut le dire : le CV muet reste « à vérifier » (phase 15, D-09).
- **D-06 — Une réanalyse repart des verdicts du modèle.** Les corrections ne survivent pas à « Relancer l'analyse » ; ce qui doit durer se dit dans les Questions, qui nourrissent le modèle et comptent comme preuve. Le pied du tableau le rappelle.
- **D-07 — La preuve dans son contexte.** La ligne dépliée montre la citation, d'où elle vient, ce qu'elle vaut, et, quand elle est dans une expérience, les lignes voisines de cette expérience (repris de la variante « Face-à-face », en petit).
- **D-08 — Les compétences hors barème** que le modèle a relevées restent visibles, dans un panneau « Autres compétences relevées ».
- **D-09 — Le chiffre qui roule** utilise `useRollingNumber`, corrigé : il restait sur une valeur intermédiaire quand la cible revenait à son point de départ en cours d'animation (défaut vu pendant le prototype).
- **D-10 — Une analyse à 0 est une analyse terminée.** `analysisComplete` testait `!!matchScore` ; un score calculé de 0 (aucune preuve) laissait l'écran en attente.

## Hors périmètre

- La fiche de synthèse client, l'indicateur de solidité du barème, le barème modifiable (lot 3).
- Les questions « à demander » par critère (les questions de l'analyse ne sont pas rattachées aux critères).
- La vue côte à côte mission / CV entier.
