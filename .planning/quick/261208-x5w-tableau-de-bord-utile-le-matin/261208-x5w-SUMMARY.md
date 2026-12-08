---
quick_id: 261208-x5w
status: complete
commits: [e510c04]
---

# Quick 261208-x5w : le tableau de bord dit quoi faire — résumé

## Fait

- `components/dashboard/dashboard-stats.ts` : `buildToReview` renvoie `{ items, total, reviewTotal }` et compte
  les fiches de CV à relire (ton `review`), après les échecs, les extractions en cours et les imports non
  lancés ; `buildTimeGroups` (IA / vous, sous-totaux, rien à zéro). Tests Vitest (44 sur ces dossiers).
- `ToReview` en tête de la colonne de gauche, cinq lignes, pied « 5 sur 22 · Voir les 22 CV à relire » vers
  `/cvs?status=reviewing` ; `app/(app)/cvs/page.tsx` lit `?status=` pour son filtre initial.
- `CvPipeline` : une barre empilée aux tons des pastilles, cinq lignes compactes, liens vers `/cvs` filtré.
- `SkillsDemand` : nom entier et taux sur une ligne, barre à trois segments séparés dessous.
- `ScoreDistributionChart` : barres CSS, meilleure tranche en haut, compte au bout ; plus de recharts ici.
- `TimeSpent` (nouveau) : le pied « Temps par opération » de « Derniers positionnements » devient un panneau.
- `components/app/measure.tsx` (`Measure`) : nombre en mono, unité en sans, dans les KPI, les taux, les durées,
  les dates relatives. « CV importés » remplace « CV analysés » (le chiffre compte tous les CV).
- En-tête de page : « Importer un CV » n'est rendu que sur téléphone ou volet replié ; une seule pilule azur.
- `DashboardSkeleton` à la nouvelle géométrie. `DESIGN.md` (§ Pages, r40) et `.hallmark/log.json` à jour.

## Écart au plan

- Débordement horizontal sous 400 px trouvé au contrôle : les deux colonnes de la grille portent `min-w-0`.
- `CvStepTrack` reçoit `labelClassName` : sur téléphone, « À reprendre » garde les trois points et cède le mot
  au nom du candidat.
- Liens de pied en `whitespace-nowrap` (« Voir le profil » passait sur deux lignes) ; anneau de focus visible
  sur les lignes de « À reprendre ».

## Vérification

- `tsc --noEmit` : 0 erreur ; `eslint` sur les fichiers touchés : 0 ; `vitest run` : 565 tests, 58 fichiers.
- Navigateur Orca (:3100, org Himeo, données réelles) : 1440 px clair et sombre ; 320, 375, 414 et 768 px sans
  défilement horizontal ni lien sur deux lignes ; volet replié : le bouton d'en-tête revient ;
  « Voir les 22 CV à relire » ouvre `/cvs` filtré sur « En relecture » (22 lignes).
- Non contrôlé à l'écran : l'état vide (aucune donnée), les lignes en échec ou en extraction de « À reprendre »
  (l'organisation n'en a pas), le squelette de chargement.
