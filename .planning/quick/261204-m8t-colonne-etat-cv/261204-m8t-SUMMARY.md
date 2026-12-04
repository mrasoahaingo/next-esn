---
phase: quick
plan: 261204-m8t
status: complete
date: 2026-12-04
---

# Quick 261204-m8t — Colonne d'état des CV : la scène « Suivi » reprise dans l'établi

Commit : 8c4039f. Première scène reportée de la landing vers le produit (DESIGN.md « Des scènes à l'établi »).

## Fait

- `cvTrack(status)` (`components/cvs/cv-status.ts`, fonction pure testée) : trois étapes nommées, Extraction → Relecture → Prêt, l'état de chacune (à venir, en cours, faite, en échec), le mot de l'étape, son ton, et l'indication quand quelqu'un doit agir (« Extraction à lancer », « Fiche à relire »).
- `CvStepTrack` (`components/cvs/cv-step-track.tsx`) : trois points (vide / anneau azur et point / coche verte / croix rouge) sur les jetons shadcn, le mot qui monte en fondu en 220 ms quand il change (`animate-in`, transform et opacité, rien en mouvement réduit), en échec l'étape fautive (`getFrenchStepShortLabel`) et la cause sur la ligne du dessous (tronquée, complète en titre), « Réessayer » sur la ligne (`Button` outline xs, spinner et « Nouvelle tentative… » pendant la relance). Texte lecteur d'écran « Étape n sur 3 ». Mode `compact` sans indication ni bouton.
- `useRetryExtraction` (`lib/queries/candidates.ts`) : POST `/api/extract`, flux vidé en arrière-plan sans être lu, invalidation liste, fiche et tableau de bord ; `workflow_last_error` ajouté au select de l'API de liste et au type de ligne.
- Branchement : tableau `/cvs` (colonne « État », bureau), cartes mobiles (sous le nom), « À reprendre » du tableau de bord (compact : la ligne est un lien). La pastille reste pour les positionnements et le pipeline. DESIGN.md : historique r31, « Signes de vie », table de report cochée.

## Vérifié

- tsc, eslint, vitest (41 tests, dont 4 nouveaux sur `cvTrack`) propres.
- Rendu contrôlé sur une page d'aperçu temporaire hors connexion (supprimée avant le commit), thèmes sombre et clair : les six statuts, l'échec avec cause et bouton, le passage en « Nouvelle tentative… », le mode compact.

## Non vérifié

- La page `/cvs` réelle et le tableau de bord (pas de session dans le navigateur Orca) : l'intégration dans le tableau est vérifiée par le type-check seulement. À regarder à la première connexion : la largeur de la colonne « État » (max-w-64) face aux messages longs, et le rafraîchissement après « Réessayer » (polling 3 s tant que le CV est en extraction).
