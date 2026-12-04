---
phase: quick
plan: 261204-p2v
status: complete
date: 2026-12-04
---

# Quick 261204-p2v — Relecture point par point : la fenêtre du héros reprise dans l'établi

Commit : 9513ac5.

## Fait

- **Le tableau des compétences devient une liste de points** (`SkillPoint.tsx`), chaque point relu comme dans le héros : pastille de niveau (Fort, Partiel, Manquant, mêmes tons), compétence, catégorie en méta, commentaire, puis **la citation du CV sur une ligne** (« Citation du CV « … » ») ; un clic l'ouvre en entier sous le point, dans une carte `bg-muted/40` : le nom du fichier du CV d'origine en mono, la citation complète, la note détaillée de l'IA. Sans preuve, « Aucune citation dans le CV » et un lien « Voir la note de l'analyse » ; sans preuve ni note, la mention seule.
- `skill-point.ts` : `evidenceOf()` (guillemets retirés, jeton `NO_EVIDENCE` ou vide → rien) et `cvFileNameOf()` (nom du fichier sans le préfixe du stockage), testés (5 tests).
- `AnalysisView` : liste `divide-y` à la place du `Table`, prop `cvFileName` ; la page la calcule depuis `candidateData.original_file_url` pour les deux usages. Imports du tableau retirés.
- Mouvement : la carte ouverte apparaît en fondu (220 ms, `animate-in`), la hauteur n'est pas animée ; rien en mouvement réduit.
- **Non reporté, à décider** : les décisions « Valider / Écarter » du héros, leur conséquence et le compteur « n relus » avec bouton verrouillé. Il n'existe pas de modèle de décision par point dans le produit ; en ajouter un (persistance, prise en compte dans la génération) est une fonctionnalité nouvelle, exclue par le périmètre « fiabilisation » de CLAUDE.md.

## Vérifié

- tsc, eslint, vitest (51 tests du dossier, dont les 5 nouveaux) propres.
- Rendu contrôlé sur une page d'aperçu temporaire hors connexion (supprimée) : quatre points (fort avec citation, partiel, manquant avec note, manquant sans rien), fermés puis ouverts, thèmes sombre et clair.

## Non vérifié

- La page réelle du positionnement (pas de session dans le navigateur Orca) : l'intégration dans `AnalysisView` pendant le streaming (`SectionShell`) et avec une longue liste n'a été vérifiée que par le type-check.
