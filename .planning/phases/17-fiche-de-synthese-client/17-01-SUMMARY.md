---
phase: 17
plan: 01
status: complete
---

# 17-01 — La fiche de synthèse client en PDF : résumé

## Livré

- `lib/services/match-sheet.ts` : `buildMatchSheet` (en-tête, « en bref », niveau et impératifs, critères du plus lourd au plus léger), `matchSheetStatus`, `formatMonthsFr`.
- `lib/services/match-sheet-pdf.tsx` : document `@react-pdf/renderer` aux couleurs du gabarit de l'organisation, `generateMatchSheetPdf`.
- `app/api/positioning/[id]/match-sheet/route.ts` : `GET`, PDF en ligne, limité à l'organisation de la session ; 409 sans barème calculé.
- Bouton « Fiche client » dans l'en-tête du Registre.

## Vérifié

- 9 tests du contenu ; 522 tests au total ; types ; lint des fichiers touchés.
- PDF produit pour le positionnement de démonstration `471d6980` et lu page par page : bandeau et logo de l'organisation, initiales du candidat (le gabarit masque le nom), « en bref », 3 lignes de niveau et d'impératifs, 11 critères avec citation, origine, durée et statut, pied avec date et pagination.
- Route appelée depuis la session de l'utilisateur : 200 `application/pdf` pour ce positionnement, 409 avec message pour le positionnement sans barème.

## Écarts au cadrage

- **Deux pages, pas une**, pour un barème de 14 lignes avec citations. Une page tient jusqu'à sept ou huit critères.
- La césure automatique de la bibliothèque est coupée (règles anglaises).

## Non vérifié

- Le clic sur le bouton lui-même (ouverture d'un onglet) : le lien et la route sont vérifiés séparément.
- Une fiche avec corrections du recruteur, en PDF réel (couvert par les tests du contenu).
- Un gabarit qui affiche le nom complet, ou sans logo.

## À savoir

- Une correction du recruteur s'enregistre 400 ms après le clic : une fiche demandée dans cet intervalle ne la contient pas encore.
