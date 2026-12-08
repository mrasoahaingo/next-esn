---
phase: quick
plan: 261208-h9v
status: complete
date: 2026-12-08
commits: [2ed3409]
---

# Quick 261208-h9v — Section Questions du positionnement : résumé

- **Lecture** : une seule colonne (le panneau vit dans la colonne 7/12 du diptyque ; les deux colonnes faisaient
  ~340 px), sections « Au candidat » / « Au client » avec « n/N » traitées ; l'en-tête compte « 2/5 ». Chaque question
  porte son état : « ? » en mono dans un cercle pointillé (à traiter), coche `success` (traitée). Les contextes
  libres deviennent « Autre précision sur le candidat / sur la mission », repère crayon, en fin de section.
- **Notes et score** : chaque note dit « Dans le score » ou « Pas encore dans le score » (filet et mot `warning`),
  comparée à `analysis_recruiter_answers` par id ou par texte (`questions-panel.utils.ts`, testé). Sans instantané,
  rien n'est affirmé. L'en-tête : « 1 note n'est pas encore dans le score : relancez l'analyse pour l'intégrer. »
  « Relancer l'analyse » reçoit l'état réel de la page (`canRunPositioningAnalysis`, enregistrement en cours),
  désactivé avec la raison en info-bulle.
- **Retirer une note** : bouton ✕ par note, sans dialogue ; « Note retirée · Annuler » à sa place, le focus sur
  « Annuler », la note revient à sa place chronologique (`restoreRecruiterAnswerEntry`, nouveau dans le store).
  Retirer ne touche pas l'instantané du score : l'alerte « Contexte modifié » de l'analyse le signale.
- **Saisie** : champ d'une ligne qui grandit, sur toute la largeur (`field-sizing-content` réduisait la textarea à
  la moitié), sans poignée ; « Ajouter » à côté (nommé par la question pour les lecteurs d'écran) ; Ctrl/⌘ + Entrée,
  aide affichée seulement pendant la saisie et pas au doigt ; le champ garde le focus ; annonce `aria-live`.
  Cibles de 44 px au téléphone.
- DESIGN.md § L'état de l'IA : règle des notes du recruteur face au score.

Vérifié sur un aperçu temporaire (supprimé), vrai composant et données fictives : clair et sombre, 1450 et 375 px
(pas de débordement, ✕ à 44 px) ; ajout au clavier, retrait, « Annuler », textes de l'en-tête. tsc, ESLint,
Vitest 409/409. **Non vérifié** : la vraie page connectée (session Clerk) avec une relance réelle.
