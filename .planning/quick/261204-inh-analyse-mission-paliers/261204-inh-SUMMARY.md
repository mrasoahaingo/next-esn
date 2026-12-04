---
phase: quick
plan: 261204-inh
status: complete
date: 2026-12-04
---

# Quick 261204-inh — Analyse de mission en paliers : la visite 02 reprise dans l'établi

Commit : bb925f4.

## Fait

- **Partagé** : `RISE` et `Resolved` sortis de la page de la fiche dans `components/app/resolved.tsx` ; `groupKeyPointsByCategory` (groupes par catégorie, rangs, « Autres », trous du flux) sorti de `MissionJobAnalysis` dans `mission-format.ts`, 2 tests.
- **Points clés** (`components/mission-job-analysis.tsx`) : `KeyPointsSkeleton` à la géométrie du tableau avant le premier point (en-tête réel, quatre lignes avec rang « #1 »… en mono, barres du libellé et du rôle, pastille vide, case vide) ; pendant le flux, chaque ligne et chaque en-tête de catégorie entre en fondu montant ; la pastille de palier est une pastille vide tant que `requirementTier` n'est pas arrivé, puis le badge (`REQUIREMENT_TIER_LABEL`) se pose ; `useFlipRows` sur le `tbody` (`data-flip-key` sur les points et les catégories).
- **Synthèse** (`mission-synthesis-panel.tsx`) : pendant le flux, les sections existent dès le départ en squelettes à la géométrie de ce qui vient (niveau attendu : pastille, ligne mono, titre et deux lignes ; résumé : trois lignes ; mots-clés : cinq puces ; à clarifier : deux lignes marquées « ? ») et chacune se résout à sa place ; les questions à clarifier portent un « ? » en mono ; chaque élément de liste et chaque mot-clé monte en fondu à son arrivée ; marges de bord réglées sur les enveloppes (`[&>:first-child_section]:pt-0`).
- **Flux** (`use-mission-job-analysis.ts`) : `withMandatoryJobPostingLists` n'est plus appliqué pendant le flux, seulement à l'analyse finie : une section absente est un squelette, pas un texte de repli.
- DESIGN.md : historique r35, « Signes de vie », table de report (reste : visite 04).

## Vérifié

- tsc, eslint, vitest propres (44 fichiers, 382 tests).
- Page d'aperçu temporaire (supprimée) dans le navigateur Orca, 1280 px, sombre et clair, flux simulé en neuf étapes : squelettes des deux panneaux ; niveau attendu puis résumé résolus ; points par importance avec la pastille vide du dernier arrivé, groupes qui se reclassent ; mots-clés puis questions « ? » ; état terminé avec « Réanalyser la fiche ». Un défaut vu et corrigé : les sections enveloppées perdaient leurs marges de bord (`first:`/`last:` sur l'enveloppe).

## Non vérifié

- La vraie page d'une mission pendant une analyse (pas de session dans le navigateur Orca) : le glissement FLIP au reclassement des groupes, la pastille différée sur un vrai flux partiel, l'absence de repli pendant le flux.
- Safari (`transform` sur `tr`, déjà noté en r33).
- La demande du client annotée et sa ligne (scène) ne sont pas reportées : la fiche de poste est déjà à côté, en entier.
