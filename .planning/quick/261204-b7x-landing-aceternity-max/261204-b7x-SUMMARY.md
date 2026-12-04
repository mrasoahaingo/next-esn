---
phase: quick
plan: 261204-b7x
status: complete
date: 2026-12-04
---

# Quick 261204-b7x — Landing : le maximum de composants Aceternity

Demande : « Essaye d'utiliser le max de composants de Aceternity. » Les réserves de 261204-93q avaient été dites ; l'utilisateur confirme. Commit code : 4c383ad.

## Fait

- **27 composants demandés au registre, 25 gardés** : `grid` n'est qu'une démo (plugin Tailwind absent), `compare` n'a pas d'images à comparer. Ajoutés aux 4 de 93q → 29 composants Aceternity sur la page.
- **Emplacements** (carte complète dans DESIGN.md r29) : héros (sticky-banner, liquid-glass + flip-words, hero-highlight + Highlight, text-generate-effect, spotlight, magnetic-button) ; bande des rubriques du schéma d'extraction (infinite-moving-cards, données réelles : clés de `extractionSchema`) ; fiabilité (card-hover-effect, 3d-card, background-gradient) ; données (tracing-beam, bento-grid, encrypted-text, evervault-card, world-map, tooltip-card) ; Bientôt (card-stack, typewriter-effect, meteors) ; final (aurora-background, cover, moving-border) ; pied (floating-dock, sparkles).
- **Assemblage** dans `components/landing/ace/ace.tsx` (client) et `ace.css` (habillage sur jetons hors @layer, images-clés spotlight/scroll/meteor/aurora que Tailwind v3 fournissait, arrêt des boucles en mouvement réduit).
- **Retouches des fichiers installés** : couleurs → jetons (tracing-beam, world-map, aurora lit ses variables chez le consommateur), `<main>` retiré d'aurora, console.log retiré de sticky-banner, aria-label du dock, clé stable et div sans lien pour card-hover-effect, ref typée de moving-border, points du héros aux jumeaux hex des jetons, magnetic-button sans bordure de debug ; exemptions ESLint par fichier (any, règles react-hooks du compilateur) commentées.
- **Dépendances** : @tabler/icons-react 3.55.0, dotted-map 3.1.0, tsparticles **3.x** (3.9.1 / react 3.0.0 : l'API v4 casse sparkles et cover), épinglées ; `pnpm-workspace.yaml` autorise pnpm à ignorer le script de build de @tsparticles/engine.
- **Héros sous 64rem** : hauteur de contenu (un écran au moins) ; le cadre de la fenêtre débordait sous la section avec le bandeau et la puce.

## Vérifié

- `tsc --noEmit` : 0 erreur ; `eslint` : 0 erreur (17 avertissements dans les fichiers installés : deps de hooks, img, variables inutilisées).
- Navigateur Orca, 1440 × 900 : chaque section capturée, tous les éléments présents (compteur DOM : 24 cartes de défilé en dev, 4 engagements, 4 faits, carte, 3 cartes en pile, 9 météores, aurore, dock, canvas d'étincelles) ; console sans erreur sur onglet neuf.
- 375 × 812 : pas de défilement horizontal, héros sans chevauchement (946 px > cadre 922), puce sur deux lignes dans un verre arrondi, dock replié.
- Non vérifié : mouvement réduit (pas d'émulation), survols réels (voir mémoire reference_orca_browser_pointer_tests), Safari (liquid-glass retombe sur un verre simple).

## À savoir

- En dev (StrictMode), infinite-moving-cards duplique deux fois les cartes (effet joué deux fois) ; en production, une fois.
- Les boucles continues sont désormais nombreuses (glint, défilé, aurore, météores, étincelles, halo) : si le défilement redevient lourd, couper d'abord aurora-background et sparkles.
