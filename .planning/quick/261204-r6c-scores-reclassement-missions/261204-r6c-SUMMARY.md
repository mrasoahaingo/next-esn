---
phase: quick
plan: 261204-r6c
status: complete
date: 2026-12-04
---

# Quick 261204-r6c — Scores et reclassement : la tuile « Score » et la scène 03 reprises dans l'établi

Commit : 305fa26.

## Fait

- **`ScoreValue`** (`components/app/score-value.tsx`) : chiffre en mono coloré par `scoreTone()`, « — » sans score, la fiabilité en un mot dessous (`scoreConfidenceLabel`, nouveau dans `lib/utils/score-tone.ts`, testé) quand elle est connue et demandée. Utilisée dans la table des positionnements d'une mission (avec fiabilité), la liste des CV (deux endroits) et « Positionnements récents » du tableau de bord.
- **`useRollingNumber`** (`lib/hooks`) : au montage le chiffre est posé tel quel ; un score qui arrive après le montage roule depuis 0, un score qui change roule de l'ancien au nouveau (500 ms, courbe de l'établi, origine au premier temps de frame) ; saut en mouvement réduit. État intermédiaire seulement pendant le roulement (pas de setState synchrone dans l'effet).
- **`useFlipRows`** (`lib/hooks`) : mesure des lignes `data-flip-key` avant et après chaque changement d'ordre, `transform: translateY` inverse puis glissement 220 ms, nettoyage à la fin ; rien en mouvement réduit, une ligne nouvelle ou retirée ne bouge pas. Branché sur le `tbody` de la table d'une mission (déjà triée par score par la page).
- `matchScoreConfidence` ajouté au type `MissionPositioning.analysis` (l'API renvoie l'analyse entière). DESIGN.md : r33, « Signes de vie », table de report.

## Vérifié

- tsc, eslint, vitest propres (score-tone : 2 tests ; missions : 42).
- Page d'aperçu temporaire (supprimée) : arrivée d'un score « — » → 84 : 16 → 38 → 61 → 75 → 81 → 84 et la ligne passe en tête avec la transition 220 ms posée sur chaque ligne déplacée ; réanalyse 69 → 91 : 72 → 79 → 89 → 90 → 91 ; thème sombre.

## Non vérifié

- La vraie page d'une mission pendant le streaming des analyses (pas de session dans le navigateur Orca). Dans l'onglet d'arrière-plan du navigateur, `requestAnimationFrame` est suspendu : un roulement observé figé à l'arrière-plan n'est pas un défaut du composant.
- Safari : `transform` sur un `tr`.
