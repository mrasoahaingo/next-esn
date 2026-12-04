---
phase: quick
plan: 261204-kq2
status: complete
date: 2026-12-04
---

# Quick 261204-kq2 — Section finale sans effet, mini-interfaces en stageshow, plan de report

Commits : ee9c59b (section finale), f406695 (scènes et corrections).

## Fait

- **Section finale** : aurora-background, cover et moving-border retirés (fichiers supprimés) ; panneau et pilule sombre de r28.
- **Stageshow sur la page réelle** : `film.mjs --gate` depuis le dossier du skill, une scène par `--select`, URL avec ancre. Films : héros, bento (5), visite (4), puis les deux nouvelles scènes, à 1440 (à 390 le film échoue sur la page réelle ; contrôle mobile au navigateur Orca).
- **Corrections sur l'existant** : héros, « steps in its box » (puces, commandes, bouton : `will-change: transform`), « dashed edge resizes » (bouton inactif en filet plein), compteur « n/3 relus » à la hauteur de ses lettres ; bento, couches sur bt-step, bandeau, e-mails, confiance. Erreurs d'hydratation de r29 : EncryptedText (brouillage tiré au sort au rendu serveur) rendu en clair avant hydratation ; Meteors retirés.
- **Deux scènes neuves** (`components/landing/stage/prospect-stage.tsx`, `assistant-stage.tsx`, `soon.css`, note dans `stage/REHEARSAL.md`) à la place des pièces Aceternity des cartes « Bientôt » : la mini-interface d'une carte est une scène, pas un effet. Itérations filmées : marges de cadrage (gouttière 12 px, troisième ligne en remplissage qui file sous le pied), pli du brouillon ouvert un temps avant les mots (il se mesurait faux), pli hors du pli de la ligne, `Thread` abandonné pour la colonne simple du gold ai-chat, bulle « me » en teinte de page.
- **Plan de report vers l'établi** : DESIGN.md « Des scènes à l'établi » (table scène → écran → composant, règles : pas de kit stageshow dans l'app, recettes reprises avec shadcn, ordre proposé : colonne d'état des CV, relecture point par point, scores et reclassement des missions). Pas encore codé : à valider.

## Vérifié

- tsc et eslint propres ; console sans erreur sur onglet neuf après rechargement.
- Gate à 1440 : scènes « Bientôt » sans ligne jamais intentionnelle propre à la scène ; restent six `kit override` (fausses alertes connues : Next regroupe le CSS du kit et de l'app) et deux `uneven gutters` sur l'article de la carte. Résidus : un saut de 3,6 px de la première ligne à l'ouverture du brouillon, la coche qui grandit au `ready` (mouvement du kit), `near-empty frames` pendant le brouillon non vu à l'image.
- Navigateur Orca : 1440 et 375, les deux cartes lisibles, pas de défilement horizontal.

## Non vérifié

Mouvement réduit ; Safari et Firefox ; le bento `bt-sheet__body` (8 px sous son dernier enfant au lieu de 18, dans le fondu) laissé tel quel.
