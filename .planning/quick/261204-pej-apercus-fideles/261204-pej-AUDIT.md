# Audit 261204-pej — Aperçus de la landing face à l'app réelle

Audit en lecture seule du 2026-12-04 (agent Explore). Les références `fichier:ligne` datent de ce jour : **vérifier chaque affirmation dans le code avant d'agir**, l'audit peut se tromper. Point vérifié : l'app n'a aucune action « Écarter » (aucune occurrence hors landing).

Constat : les aperçus ne réutilisent quasiment aucune primitive de l'app, et plusieurs libellés sont inventés (« Confiance », « Valider/Écarter », « CV adapté », « Attendu/Bonus », « Prêt à relire », « Brouillon à relire »).

## 0. Référentiel de l'app

### Vocabulaire
- Fil d'Ariane (`components/app-breadcrumbs.ts:8-55`) : « Accueil › CVs › CV › Positionnement », « Accueil › Missions › Mission », « Accueil › Équipe ». Séparateur `ChevronRight`, dernier élément `font-medium` (`components/app-header.tsx:41-53`).
- Barre latérale (`components/unified-sidebar.tsx:187-199`) : Tableau de bord, CVs, Missions, Mes technos, Organisation, Équipe, Compétences équipe.
- Statuts CV (`components/cvs/cv-status.ts:17-24`) : Importé, En extraction, En relecture, Prêt, Généré, Échec. Piste (`:87-103`) : Extraction → Relecture → Prêt ; indications « Fiche à relire », « Extraction à lancer », « Échec de l'extraction ».
- Statuts positionnement (`cv-status.ts:26-34`) : Brouillon, Analyse en cours, Analysé, Génération en cours, Généré, Exporté, Échec.
- `StepDot` (`components/app/step-dot.tsx:13-18`) : à venir, en cours, faite, en échec. `WorkflowStepList` (`components/workflow/WorkflowStepList.tsx:21-35`) : En attente, En cours, Terminé, Erreur.
- Panneaux de travail IA : « En cours » (pastille qui respire), « Terminée », « Échec », compteur « 3 / 5 étapes » (`WorkflowStatusPanel.tsx`) ; extraction « 3/5 » (`app/review/components/ExtractionProgress.tsx`).
- Score : demi-anneau `ScoreGauge`, chiffre mono coloré, « / 100 » avec espace ; ton ≥70 success, ≥40 warning, sinon destructive (`lib/utils/score-tone.ts`). Méta d'en-tête : « 84 / 100 · fiabilité élevée · 5 compétences fortes sur 7 » (`app/review/[id]/positioning/[positioningId]/page.tsx` ~957-968).
- « Fiabilité », jamais « Confiance » : « Fiabilité élevée / moyenne / faible / non évaluée » (`.../components/relevance-badge.ts`), en minuscules dans les listes.
- Compétences : Fort / Partiel / Manquant ; expériences : Forte / Moyenne / Faible ; bouton « Citation du CV » (`SkillPoint.tsx`).
- Paliers des points clés (`components/missions/mission-format.ts`) : Bloquant / Indispensable / Important / Souhaitable (err/warn/info/neutral) ; niveaux Junior, Confirmé, Senior, Expert / lead.
- Positionnement : stepper « 1 Analyse du matching · 2 E-mails · 3 CV retravaillé » (`PositioningStepper.tsx`) ; bouton principal unique selon l'étape : Analyser le matching → Rédiger les e-mails → Générer les e-mails → Retravailler le CV → Générer le CV → Exporter le PDF (`page.tsx` ~890-937).
- Fiche CV (`app/review/[id]/page.tsx`) : onglets Identité, Résumé, Compétences, Formations, Expériences ; actions « Positionner le CV » (outline), « Valider le CV » (default), « Annuler l'extraction » (ghost), « Sauvegarder » ; pastilles « Modifications non sauvegardées », « Validé », « Enregistré ».
- Mission (`app/positions/[id]/page.tsx`) : onglets « Fiche et analyse » / « Positionnements [n] » ; bouton « Positionner des CV » ou « Analyser la fiche » ; panneaux « Synthèse » (Niveau attendu, Résumé, Mots-clés de matching, « À clarifier avec le client », Points de vigilance) et « Points clés et barème » (`components/mission-job-analysis.tsx`) ; table « CVs sur cette mission » (Candidat / Score / Statut / Ajouté / Actions, `components/missions/mission-positionings-table.tsx`), triée par score.
- E-mails (`EmailsGenerationStep.tsx`, `EmailEditor.tsx`) : panneau « E-mail client » (onglets Complet / Premier contact / Points clés) et « E-mail candidat » (« Proposition de la mission au candidat. ») ; champ « Objet » seulement.
- Suppressions : « Supprimer ce CV ? » / « … ce positionnement ? » / « … cette mission ? », boutons « Annuler » / « Supprimer » (`variant="danger"`).
- Équipe (`app/settings/team/page.tsx`) : `Badge` outline avec icône `Crown` « Admin », `User` « Membre », avatar + e-mail en seconde ligne, pastille « Vous ».

### Primitives
- `Button` (`components/ui/button.tsx`) : `rounded-full` ; `default`=`pill-azur`, `outline`=`pill-quiet`, `secondary`=`pill-dark`, `ghost`, `danger`, `destructive`, `link` ; tailles default h-8, xs, sm, lg, icon.
- `@utility` dans `app/globals.css` : `glass-card`, `glass-window`, `pill-azur`, `pill-dark`, `pill-quiet`, `app-canvas`, `bg-field`.
- `Badge` (`components/ui/badge.tsx`) h-5. `StatusBadge` (`components/app/status-badge.tsx`) : la pastille de statut de toute l'app (h-6, rounded-full, bordure /30, fond /10, point, tons ok/warn/err/info/neutral, `pulse`).
- `Panel` / `PanelHeader` / `PanelBody` / `PanelFooter` (`components/app/panel.tsx`), `PageHeader`, `StepDot`, `InitialsAvatar` (`primary/10`, pas de couleur par personne), `ScoreValue`, `ScoreGauge`, `TabsList variant="line"`.

### Contraintes pour réutiliser ces composants dans la landing
- Les jetons de l'app sont globaux (`app/layout.tsx`) ; thème clair par défaut, sombre seulement sous `.dark`. La landing est claire.
- Les Stage du kit stageshow tournent en `theme="dark"` avec les jetons `--color-*` de la landing : vérifier le rendu des composants de l'app dans une scène.
- Classes `dark:` : voir la note de la mémoire projet, `@variant dark (&.dark)` ne vise que l'élément porteur de `.dark`.
- `PanelHeader` ne transmet pas les props supplémentaires (pas de `data-target`) ; `Button`, `StatusBadge`, `Panel` les transmettent.
- `SkillPoint` gère son propre état d'ouverture : le script du curseur ne peut plus l'ouvrir sans prop contrôlée (ou recopie).
- `Tabs` / `Tooltip` (base-ui) sont lourds dans un Stage mis à l'échelle.

## 1. Héros — `components/landing/hero-review.tsx`, `components/landing/hero/hero-stage.tsx`
Équivalent : `app/review/[id]/positioning/[positioningId]/page.tsx`, étape 1 (AnalysisView : Score, Compétences via SkillPoint, MatchingReadout).
- Inventé : « Valider / Écarter », « 2/3 relus », « Tout est relu », « Retiré de l'analyse », « Vos décisions, appliquées ». Dans l'app on relit les points (pastille, texte, citation dépliable) sans décider.
- « Point fort / faible / À clarifier » → `StatusBadge` Fort / Partiel / Manquant. « Confiance élevée » (barre de titre) → « Fiabilité élevée » sous la jauge. « Générer le CV adapté » → bouton contextuel (« Rédiger les e-mails » à l'étape 1). « CV adapté / E-mail au client / E-mail à Camille » → « CV retravaillé / E-mail client / E-mail candidat ». « Score pondéré », « Fondé sur les 5 dernières années » : absents de l'app.
- Score : anneau plein « 84/100 » → demi-anneau `ScoreGauge`, mono coloré, « / 100 », arc de fiabilité.
- Manquent : coque (barre latérale, en-tête 48 px, fil « Accueil › CVs › CV › Positionnement » au lieu de « Positionnements › Camille Durand »), h1 « Camille Durand × Tech lead Java… », méta mono, stepper, panneaux « Score » (« Relancer l'analyse », outline sm) et « Compétences ».
- Primitives : `eg-chip`, `eg-btn`, `eg-ctl` → `StatusBadge`, `Button`.
- Déjà juste : « Citation du CV » et la carte `CV_….pdf` (cf. `SkillPoint.tsx`).
- Le script (`hero-stage.tsx`) vise `keep-java`, `quote-kafka`, `keep-dispo` et `HeroReviewApi.decide` : à réécrire, avec `POSTER_VERDICTS` et `hero/REHEARSAL.md`. La carte flottante « E‑mail à Camille · Brouillon » (`eg-float--mail`) doit suivre le vocabulaire réel.
- CSS : `app/landing.css` (`.eg-review*`, `.eg-score*`, `.eg-chip`, `.eg-ctl`, `.eg-btn`), `hero/hero-stage.css`. `.eg-chip` / `.eg-btn` sont partagés avec la fenêtre de suivi et la nav.

## 2. Bento — `components/landing/bento/bento-tiles.tsx` (+ `bento.css`, qui dépend de `.eg-ss` dans `stage/stage.css`)
- ScoreTile : « Indispensable / Attendu / Souhaité » → « Indispensable / Important / Souhaitable » ; « Confiance moyenne » → « Fiabilité moyenne » ; « 77/100 » → « 77 / 100 » mono coloré ; marques muettes → Fort / Partiel / Manquant ; titre → « Points clés et barème ».
- LevelsTile : libellés « Junior, Confirmé, Senior, Expert / lead ».
- BrandTile : pas d'équivalent utilisateur (seul « Logo de l'application » dans les réglages d'organisation ; couleurs dans `/templates`, super-admin).
- MailsTile : « CV adapté » → « CV retravaillé » ; « Client / Consultante » → « E-mail client / E-mail candidat » ; « Brouillon » n'est pas un statut d'e-mail.
- TrackTile (réel : `components/cvs/cv-step-track.tsx`) : « Extraction / Analyse / Rédaction » → « Extraction / Relecture / Prêt » ; « Prêt à relire » → « En relecture » puis « Prêt » ; méta → mots de `StepDot` ; `Check` du kit → `StepDot`.
- Le `Badge` du kit (`components/stageshow/kit/controls/Badge.tsx`) → `StatusBadge`.

## 3. Visite — `components/landing/stage/*-stage.tsx` (+ `stage.css`)
- Extract (réel : `components/dashboard/cv-dropzone.tsx`, puis `app/review/[id]/page.tsx` + `ExtractionProgress`) : ajouter « ou cliquez pour parcourir vos fichiers » + « Parcourir » (outline sm) ; « Nouvelle fiche / Consultant » inventés → h1 « CV en cours d'extraction », nom + `InitialsAvatar`, « CV importé le … » ; pastilles « En attente du CV / Lecture en cours / Fiche prête à relire » → panneau « Extraction » compteur « 3/5 », description de phase, `StatusBadge` « En cours », puis « En relecture » / « Fiche à relire » ; lignes → onglets Identité, Résumé, Compétences, Formations, Expériences (« Langues » n'est pas un onglet) ; phases d'envoi « Envoi… », « Création de la fiche… ».
- Mission (réel : `app/positions/[id]/page.tsx`, `mission-synthesis-panel.tsx`, `mission-job-analysis.tsx`) : paliers → Bloquant / Indispensable / Important / Souhaitable ; « Niveau attendu : Senior, 8 ans et plus » → `StatusBadge` info « Senior » + « 8 ans min. selon la fiche » mono ; « Points clés, par importance » → « Points clés et barème » ; « À clarifier avant de répondre » → « À clarifier avec le client » ; manquent les onglets « Fiche et analyse » / « Positionnements n » et l'état d'analyse.
- Ranking (réel : `mission-positionings-table.tsx`) : titre → « CVs sur cette mission » + compteur ; en-têtes Candidat / Score / Statut / Ajouté ; `StatusBadge` « Analysé » ; sous-lignes « En intercontrat / Consultante / Candidat » inventées ; avatars colorés → `InitialsAvatar` ; `Meter` → `ScoreValue` mono coloré + « fiabilité élevée » ; badge « Confiance élevée » inventé ; « Citation du CV » absent de la table.
- Email (réel : `EmailsGenerationStep.tsx`, `EmailEditor.tsx`, `EmailDraftStream.tsx`) : « Brouillon d'e-mail » → « E-mail candidat » / « Proposition de la mission au candidat. » ; pas de champ « À », seulement « Objet » ; barre de mise en forme manquante ; « Rédaction du brouillon… » → « Génération : e-mail candidat » + `StatusBadge` « En cours » ; « Brouillon à relire » inventé.
- Le `Window` du kit (feux macOS) n'a pas d'équivalent : le vrai chrome est la barre latérale et l'en-tête 48 px.

## 4. Fenêtre de suivi — `components/landing/status-window.tsx` (CSS `.eg-board`, `.eg-line` dans `app/landing.css`)
Équivalent : `app/cvs/page.tsx` + `components/cvs/cvs-table.tsx` (panneau « Candidats », colonnes Candidat / État / Positionnements / Mis à jour / Actions) + `cv-step-track.tsx`.
- Juste : « Réessayer » / « Nouvelle tentative… » (Button outline xs).
- « Suivi de la semaine · 4 consultants » inventé ; « Analyse 3/5 », « Extraction 2/5 » → « Analyse en cours » / « Extraction en cours » + trois `StepDot` ; « À valider » → « En relecture » ; « Validé » → « Prêt » ; « Relancer » → « Relancer l'analyse » ; icônes dans les pastilles → point coloré.

## 5. « Bientôt » — `stage/prospect-stage.tsx`, `stage/assistant-stage.tsx` (+ `soon.css`)
Aucun équivalent ; aligner seulement les éléments génériques : `StatusBadge` (ok, info + pulse), « Brouillon » en neutral, `InitialsAvatar`, `Button`.

## 6. Rôles et suppression — `components/landing/ace/ace.tsx` `RolesPeek` / `DeletePeek` (CSS `.eg-peek*` dans `ace/ace.css`)
- RolesPeek (réel : `app/settings/team/page.tsx`, panneau « Membres ») : « Administrateur » → `Badge` outline + `Crown` « Admin » ; « Membre » + `User` ; avatar et e-mail en seconde ligne ; pastille « Vous » ; « Réglages de l'organisation : administrateurs » est une formulation de landing.
- DeletePeek (réel : `DeleteCandidateDialog`, `app/review/[id]/page.tsx`) : « Supprimer la fiche » → dialogue « Supprimer ce CV ? », « Annuler » + « Supprimer » `danger` ; les lignes rayées une à une sont une métaphore inventée.
