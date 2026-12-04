---
phase: quick
plan: 261204-pej
status: complete
commit: 347ce4f
---

# Quick 261204-pej — Résumé

Quatre agents Orca (un worktree chacun, partis de 93b7009), relus et fusionnés dans `main`, puis retouches du coordinateur.

## Par lot
- **A, héros** (98c6f4b) : la vraie page de positionnement. Fil « Accueil › CVs › CV › Positionnement », en-tête et méta mono, panneau Score (`ScoreGauge` « 84 / 100 », « Fiabilité élevée », « Relancer l'analyse »), Compétences avec `SkillPoint` (Fort / Partiel / Manquant, « Citation du CV »), stepper « Analyse du matching · E-mails · CV retravaillé », puis l'étape E-mails (panneau Génération et `WorkflowStepList`, « E-mail client » / « E-mail candidat »). Plus de « Valider / Écarter ». `SkillPoint` reçoit une ouverture contrôlée optionnelle (`open`, `onOpenChange`, `lineData`), test ajouté, comportement de l'app inchangé.
- **A, fenêtre de suivi** (e77a78a) : la liste des CVs réelle (statuts de `cv-status.ts`, `StepDot`, « Réessayer », « Relancer l'analyse »).
- **A, socle** (f855202, 4cb2222) : remises à zéro de `.eg` dans `@layer base` ; conteneur `.eg-appui` (`all: revert-layer` contre la remise à zéro du kit stageshow, `--text-xs` à 12 px).
- **C, bento** (78aa4c1, 2e46a4d) : Panel, StatusBadge, ScoreGauge, StepDot, InitialsAvatar ; paliers, fiabilité, niveaux, deux e-mails, piste d'un CV réels. Tuile Charte inchangée, à arbitrer (voir REHEARSAL.md du bento).
- **D, visite et « Bientôt »** (0c7ca61, 661699f, 767b7b0) : coque `AppWindow` avec fil d'Ariane réel ; dépôt et fiche en extraction, mission (onglets, « Points clés et barème », Synthèse), table « CVs sur cette mission », panneau « E-mail candidat » ; cartes « Bientôt » avec pastilles et avatars de l'app.
- **E, rôles et suppression** (88dcff3) : panneau « Membres » de la page Équipe (Admin + Vous, sélecteur de rôle pour les autres) et dialogue « Supprimer ce CV ? ».

## Retouches du coordinateur
- 4f324fe : « CV retravaillé » et « fiabilité » dans les textes de la page (visite, FAQ, cartes de confiance, description).
- 8521b2f : table de classement, colonne « Ajouté » masquée dans le gros plan (le nom n'avait que 57 px).
- 347ce4f : cadre du héros `min(30rem, 72svh)` sur téléphone (15rem ne montraient que l'en-tête).

## Contrôles
- tsc 0 erreur, ESLint sans erreur (2 avertissements préexistants dans landing.tsx), vitest 388/388.
- Visuel sur :3100 : héros à 1440 px (début et fin de la scène) et 375 px, les quatre scènes de la visite à 1008 px, bento à 1440 px (capture du lot C), « Vos données » à 1440 et 375 px (captures du lot E). Pas de défilement horizontal à 375 px.
- Non contrôlé : le vrai dashboard derrière Clerk (référence = code des pages) ; survols au pointeur réel.

## Reste ouvert
- Tuile « À votre charte » du bento : l'utilisateur d'une ESN ne règle ni couleurs ni logo du dossier ; pistes « Pondération du matching » ou « Contexte pour l'IA ».
- `.eg-peek button { revert-layer }` (lot E) est devenu redondant avec le socle du lot A ; sans effet gênant.
