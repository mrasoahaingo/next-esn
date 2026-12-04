---
phase: quick
plan: 261204-mfq
status: complete
date: 2026-12-04
---

# Quick 261204-mfq — La recette « Verre doux » sur CVs, missions et positionnement

Commit : fc4dda2.

## Fait

- Pages `/cvs`, `/positions`, `/positions/[id]`, `/review/[id]`, `/review/[id]/positioning` et le détail d'un positionnement : plus de `bg-shell` opaque, la toile à fuites pastel se voit ; alertes d'erreur sur `glass-card`.
- Barres d'outils des CV et des missions : recherche en champ standard, puces de filtre givrées (`pill-quiet`), l'active en lavis azur.
- Champs simulés (squelette de la fiche, brouillon d'e-mail), corps des éditeurs d'e-mail et Markdown, pastilles de compétences : `bg-field`. Citation dépliée d'un point : puce givrée. Liste de suggestions des expériences : `popover` et `--panel-shadow-sm`.
- Aperçu PDF (panneau, plein écran, comparaison des deux CV) dans un creux `bg-panel-soft`, coins du panneau respectés.
- Dialogue de comparaison des CV et historique des analyses : la toile dedans, colonnes en panneaux givrés, en-tête collant opaque.
- Import de fiche de poste et info-bulle des modèles : violet et ambre passés à l'azur et à `warning`, plus de texte sous 0,75 rem, plus de capitales espacées.
- Primitives : onglets en pilules (actif en puce givrée, segmenté en azur), pouce d'interrupteur clair dans les deux thèmes, info-bulle des graphiques, `Sheet` et volet mobile sur `popover`. `StepDot` sur `popover`.
- DESIGN.md : historique r38.

## Vérifié

- tsc propre (l'erreur de `lib/utils/cv-sanitize.ts` vue en r37 ne se reproduit plus), eslint 0 erreur, vitest 385 tests.
- Page d'aperçu temporaire (supprimée) dans le navigateur Orca, 1440 px, clair et sombre : liste des CV avec un positionnement déplié et un échec avec « Réessayer », barres d'outils, trois points d'analyse dont une citation dépliée, import de fiche de poste, onglets, interrupteurs.

## Non vérifié

- Les vraies pages derrière Clerk (pas de session dans les navigateurs) : synthèse de mission, table des positionnements d'une mission, éditeur TipTap réel, aperçu PDF avec un vrai PDF.
- Le téléphone pour ces pages.
