---
phase: 16
plan: 01
status: complete
commits: [518d9e4, d9a9e50, 86afbcb, 749ea2f, 5305ca8, d8a22a5]
---

# 16-01 — Le Registre à l'étape 1 : résumé

## Livré

- `lib/schema.ts`, `lib/services/positioning-rubric-score.ts` : `recruiterVerdict` et `computedFactor` sur un critère, décision `blocked`, `applyRecruiterVerdict`, `resetRecruiterVerdicts`, `criterionState`, `skillMatchesForKeyPoint`.
- `components/matching-register.ts` : lignes et segments du Registre (exigence, position, nuance, points, citations avec origine et lignes voisines).
- `components/MatchingRegister.tsx` : tableau « Barème de la mission », sélecteur à trois positions, ligne dépliée, pied (corrections, total) ; `RegisterSumBar`.
- `components/AnalysisView.tsx` : sections `verdict` et `details` ; en méthode `rubric`, le panneau Score montre la somme dessinée, la décision et les éliminatoires ; les compétences hors barème passent dans « Autres compétences relevées ».
- `page.tsx` : Registre en pleine largeur au-dessus de la grille ; corrections appliquées tout de suite et enregistrées dans l'analyse après 400 ms ; `analysisComplete` accepte un score de 0.
- `lib/hooks/useRollingNumber.ts` : le roulement repart de la valeur affichée.
- `lib/services/positioning-evidence.ts` (phase 15) : une citation d'un seul mot trouvée dans une ligne du CV rend la ligne entière.
- Prototype `app/prototypes/` supprimé.

## Vérifié

- `npx vitest run` : 489 tests passent, dont `lib/config/app-routes.test.ts` (le prototype n'existe plus) ; `npx tsc --noEmit` ; lint des fichiers touchés.
- **À l'écran, sur les vrais composants** : une page de contrôle jetable a rendu `AnalysisView` avec un jeu d'essai passé par les vraies fonctions (vérification des citations, barème). Constaté à 1440 px : score 74, correction d'un verdict (74 → 83, ligne « Corrigé par vous », pied mis à jour), éliminatoire « Non satisfait » (décision « Écarté par un critère éliminatoire »), retour à l'analyse, ligne dépliée avec la citation dans son expérience, panneau des compétences hors barème, console sans erreur. La page de contrôle a été supprimée avec le prototype.
- La page du positionnement de démonstration (analyse sans barème) s'affiche comme avant.

## Non vérifié

- Le Registre dans la vraie page, avec une vraie analyse : aucune analyse à barème n'existe pour l'organisation de la session, et les appels au modèle échouent en dev (voir phase 15).
- L'enregistrement réel d'une correction (`PATCH /api/positioning/[id]`) : le chemin est celui déjà utilisé par la page, mais il n'a pas été exercé.
- Mobile, thème Nuit, mouvement réduit.

## Écarts au prototype

- Pas de question « à demander » par critère : les questions de l'analyse ne sont pas rattachées aux critères.
- Pas d'animation d'entrée de la barre de somme.
- La position « Partiel » regroupe « partiel » et « mentionné » ; la nuance s'écrit sous le sélecteur.
