---
phase: quick
plan: 261204-iy0
status: complete
date: 2026-12-04
---

# Quick 261204-iy0 — Streaming des brouillons : la visite 04 reprise dans l'établi

Commit : 6d98e1b.

## Fait

- **`draftParagraphs`** (`app/review/[id]/positioning/[positioningId]/components/draft-stream.ts`, 3 tests) : le HTML partiel du corps ramené à des paragraphes et éléments de liste, chacun en mots ; entités décodées, balises coupées tolérées, espaces insécables gardées dans leur mot.
- **`EmailDraftStream`** : le brouillon pendant que l'IA l'écrit, à la géométrie de l'éditeur (objet dans son champ, ou une barre tant qu'il n'est pas là ; corps dans la boîte de 300 px). Une couche « Rédaction du brouillon… » et trois lignes tiennent la boîte, puis sortent entièrement (220 ms) au premier mot ; chaque mot, clé par index, entre en fondu seul (350 ms, opacité ; rien en mouvement réduit), les mots déjà là ne bougent plus ; listes et paragraphes respectés.
- **`EmailsGenerationStep`** : pendant une exécution d'e-mails, une branche active ou un e-mail attendu affiche `EmailDraftStream` à la place du squelette et de l'éditeur ; la branche finie, l'éditeur TipTap reprend au même endroit, préchargé pendant le flux (`import('./EmailEditor')`).
- DESIGN.md : historique r36, « Signes de vie », table de report (les six scènes sont reportées ; titre de la section passé à « fait en r31–r36 »).

## Vérifié

- tsc, eslint, vitest propres (45 fichiers, 385 tests).
- Page d'aperçu temporaire (supprimée) dans le navigateur Orca, 1100 px, sombre : boîte avec « Rédaction du brouillon… » et l'objet en barre ; objet arrivé et texte à mi-course (« … parcours. Avan ») sans que la boîte bouge ; texte complet avec sa liste et sa signature. Un défaut vu et corrigé : l'espace insécable (« 6 janvier », « ? ») était coupée comme un espace.

## Non vérifié

- La vraie génération d'e-mails (pas de session dans le navigateur Orca) : la bascule brouillon → éditeur à la fin d'une branche, le préchargement de l'éditeur, le rendu du HTML réel du modèle.
- Le thème clair pour cette pièce (mêmes jetons que l'éditeur).
- La photo du face-à-face et le badge « Brouillon à relire » (scène) ne sont pas reportés : l'étape s'appelle déjà « E-mails à relire », et rien ne part seul.
