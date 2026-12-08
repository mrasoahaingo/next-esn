---
quick_id: 261208-rk3
status: complete
commits: [0f7f283, ec40f10, 45e65a9]
---

# Quick 261208-rk3 : l'aperçu PDF ne clignote plus — résumé

## Fait

- `lib/utils/pdf-bytes.ts` : `pdfBytesEquivalent` neutralise `(D:…)` et `/ID [<…> <…>]` avant de comparer.
  Tests Vitest ; vérifié aussi sur de vrais PDF du projet (même CV généré à 1 s d'écart : 63 octets
  différents, reconnus équivalents ; résumé modifié : détecté).
- `components/app/pdf-pages.tsx` + `pdf-view.tsx` (chargé sans SSR) : react-pdf 11.1 / pdfjs-dist 6.5.438
  (épinglé, le worker est résolu par `new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url)`,
  ça marche avec Turbopack). Deux emplacements A/B, échange quand toutes les pages sont dessinées,
  octets copiés dès réception de l'URL, largeur de rendu arrondie au pas de 120 px et canvas ramené à
  100 % en CSS (`app/globals.css`, `.pdf-pages`).
- Branché dans `PdfPreview` (panneau + plein écran), la comparaison du positionnement et l'éditeur de
  gabarit (panneau collant à hauteur d'écran, indicateur de génération dans l'en-tête au lieu du voile).
  `lib/utils/pdf-embed.ts` supprimé.

## Écart au plan

- Pas de changement dans les stores (`setPdfBlobUrl`) : comme le composant copie les octets dès qu'il
  reçoit l'URL, la révocation immédiate de l'ancienne URL ne gêne plus.
- `suspense={false}` sur `<Document>` : react-pdf 11 suspend par défaut ; la version cachée qui charge
  faisait alors masquer tout le bloc par React (display:none) puis redessiner les canvas visibles
  (~600 ms de vide à chaque version). Trouvé à la mesure, corrigé.

## Vérification

- `pnpm vitest run` : 419 tests passent. `tsc --noEmit` : seule erreur `lib/utils/cv-sanitize.ts:155`,
  antérieure et hors périmètre. ESLint propre sur les fichiers touchés.
- Navigateur Orca (:3100), éditeur de gabarit, 5 modifications de « Ligne secondaire » (non enregistrées) :
  5 échanges, 0 image sans page visible, 0 écriture sur les canvas visibles (compteur par image +
  interception de `canvas.width`). Avant le correctif Suspense : ~600 ms de vide par version.
- Fiche CV : 4 pages dessinées, plein écran net (bitmap 1 680 px pour 736 px affichés, écran ×2).
- Non vérifié à l'écran : la boîte « Comparer » du positionnement (le seul positionnement de l'org de test
  n'a pas de CV retravaillé ; en générer un lancerait l'IA et modifierait les données). Même composant.
