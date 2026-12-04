---
phase: quick
plan: 261204-i5q
status: complete
date: 2026-12-04
---

# Quick 261204-i5q — Zone de dépôt et squelette de la fiche : la visite 01 reprise dans l'établi

Commit : f2c89ce.

## Fait

- **`useUploadCv`** (`lib/queries/candidates.ts`) passe par `XMLHttpRequest` pour lire la progression réelle de l'envoi et l'expose (`progress`, 0–1 ; `null` au repos et après un échec ; reste à 1 après le succès, le temps que la fiche s'ouvre). Réponse typée `{ id }`. `formatFileSize` (Ko / Mo, virgule) dans `lib/utils/format.ts`, testé.
- **`CvDropzone`** (`components/dashboard/cv-dropzone.tsx`) : le panneau du premier lancement porte la carte de la scène, à sa taille dès le départ (contour pointillé, tuile `Upload`, « Déposez un CV, PDF ou Word », « Parcourir ») ; survolée par un fichier : fond `primary/5` et contour `primary` ; fichier choisi : la même cellule devient la ligne du fichier (tuile `FileText`, nom, taille, « Envoi… » qui monte en fondu) avec une jauge de 2 px qui suit la progression réelle (`scaleX`, 220 ms), puis « Création de la fiche… ». Variante bouton : plus de spinner, le mot change (« Envoi du CV… », « Création de la fiche… ») et une jauge fine court au bas du bouton. `/cvs` et `/dashboard` passent `progress` et `file` (`uploadCv.variables`).
- **`StepDot`** (`components/app/step-dot.tsx`) : le point d'état sorti de `CvStepTrack` (qui l'utilise désormais) pour être partagé avec les onglets du dossier.
- **Fiche `/review/[id]`** : `CvSectionSkeleton` (`app/review/components/`) à la place de `TabSkeleton` : en-tête et libellés réels (champs de l'identité, catégories de compétences), barres à la hauteur de ce qu'elles remplacent (champ de 32 px, ligne, pastille, entrée en deux lignes avec sa date) ; la section résolue monte en fondu à sa place (`Resolved`, 220 ms, seulement pendant l'extraction) ; les onglets portent le `StepDot` (à venir / en cours / extraite) au lieu du point qui pulsait, et leur compteur roule (`TabCount` sur `useRollingNumber`).
- DESIGN.md : historique r34, « Signes de vie » (zone de dépôt, squelette), table de report (reste : visite 02, visite 04).

## Vérifié

- tsc, eslint, vitest propres (44 fichiers, 380 tests ; `format.test.ts` : 3).
- Page d'aperçu temporaire (supprimée) dans le navigateur Orca, 1280 px, sombre et clair : carte de dépôt vide → ligne du fichier « CV_Camille_Durand.pdf · 412 Ko » avec jauge → « Création de la fiche… » sans que la carte bouge ; bouton d'en-tête « Importer un CV » → « Envoi du CV… » (jauge) → « Création de la fiche… » ; les cinq squelettes, les quatre états du `StepDot`, l'entrée en fondu d'une section résolue. Deux défauts vus et corrigés : barres des entrées Formations / Expériences invisibles (colonne sans largeur, `flex-1`), contour pointillé hérité de `Empty` sur le panneau (`border-solid`).

## Non vérifié

- La vraie fiche pendant une extraction (pas de session dans le navigateur Orca : `/cvs` et `/review` répondent 404 sans connexion) : la bande d'onglets avec ses points, le passage squelette → formulaire sur le flux réel, le roulement des compteurs.
- Un vrai envoi (progression XHR sur `/api/upload`) et la redirection ; Safari.
- Le vol du fichier depuis le CV papier n'est pas reporté (illustration de la scène, pas un geste du produit) ; le bouton d'en-tête change de largeur avec son libellé.
