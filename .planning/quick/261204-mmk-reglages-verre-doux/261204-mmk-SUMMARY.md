---
phase: quick
plan: 261204-mmk
status: complete
date: 2026-12-04
---

# Quick 261204-mmk — La recette « Verre doux » sur les réglages et l'administration

Commit : b9f7905.

## Fait

- `/settings/profile` : `PageHeader`, un panneau « Technologies » avec compteur et filtre dans l'en-tête, tableau aux dates en mono, état vide avec une action.
- `/settings/team/skills` : `PageHeader` avec « Membres » en bouton `outline`, deux panneaux en diptyque (par technologie en tableau, par membre en liste à initiales).
- `/settings/organization` : quatre panneaux (Identité, Logo de l'application, Contexte pour l'IA, Pondération du matching avec « Valeurs par défaut » dans l'en-tête), bouton « Enregistrer » en pilule azur à droite, encart de la pondération en surface teintée, textes réécrits sans tiret cadratin.
- `/settings/team` : panneaux Inviter, Membres (compteur) et Invitations en attente, avatars à initiales, rôles en pastilles (support en azur, admin en surface teintée, membre neutre), lien d'invitation en lavis azur, filets `--glass-line` à la place des `white/5` invisibles en clair, noms accessibles sur les boutons d'icône.
- `/admin` : `PageHeader`, onglets segmentés, six `KpiCard`, panneau des organisations (chiffres en mono, coût en encre et non en émeraude). Composants LLM : `glass-card`, modales sur `popover` avec `--panel-shadow`, plus de texte sous 0,75 rem.
- `Button` `danger` (pilule rouge pleine) pour les six `AlertDialogAction` de suppression de l'app ; ombre par thème en variable `--danger-shadow`.
- DESIGN.md r39.

## Découvert

- `@variant dark (&.dark)` dans `app/globals.css` ne vise que l'élément qui porte `.dark` (le `<html>`), pas ses descendants : aucune classe `dark:` ne s'applique dans l'app. Le thème sombre marche parce que tout passe par les variables. Non corrigé ici : réparer le variant activerait d'un coup toutes les classes `dark:` des primitives shadcn, à revoir à part.

## Vérifié

- tsc, eslint (0 erreur), vitest (385 tests).
- Page d'aperçu temporaire (supprimée) dans le navigateur Orca, 1440 px, clair et sombre : en-tête, onglets segmentés, six chiffres clés, panneau de formulaire avec encart et interrupteur, liste des membres avec pastilles de rôle, boutons Annuler / Retirer / Inviter.

## Non vérifié

- Les vraies pages derrière Clerk (pas de session) : formulaire d'organisation rempli, envoi du logo, modales des tâches LLM, historique des appels.
- Le téléphone.
- Hors de cette passe : `/templates/[id]` (encore `glass-panel`, remappé), `/org-selection` (`app-surface`) et la modale d'accueil (neon et violet).
