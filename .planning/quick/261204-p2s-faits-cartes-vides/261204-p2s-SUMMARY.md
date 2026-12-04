---
phase: quick
plan: 261204-p2s
status: complete
commit: d0d51ea
---

# Quick 261204-p2s — Résumé

## Fait

- `components/landing/ace/ace.tsx` : deux en-têtes décoratifs (aria-hidden) dans FactsBoard.
  - `RolesPeek` : trois membres fictifs (Claire Roy, Administrateur ; Thomas Nguyen et Sarah Benali, Membre) et une ligne verrouillée « Réglages de l'organisation : administrateurs ».
  - `DeletePeek` : fiche de Julien Moreau, CV d'origine.pdf, 3 positionnements, et la pilule rouge « Supprimer la fiche ». Au survol de la carte, les trois lignes se rayent et pâlissent l'une après l'autre (90 ms d'écart) ; transition coupée sous prefers-reduced-motion.
- `components/landing/ace/ace.css` : bloc `.eg-peek*` sur les jetons (paper-3, recette givrée des lignes, accent-wash pour l'admin, err-wash pour la suppression). `.eg-peek` et `.eg-vault` prennent `flex: 1` : la carte « Privé » ne laisse plus de vide non plus.

## Contrôle

- Navigateur Orca, :3100, 1008 px : les quatre cartes pleines, titres alignés sur la première rangée, survol de la suppression vérifié.
- 375 px (iframe) : pas de défilement horizontal, aucun nom tronqué (« Claire Lefèvre » l'était, raccourci en « Claire Roy »).
- La landing n'a pas de thème sombre : rien à contrôler de ce côté.
- ESLint propre, tsc sans erreur.

## Hors périmètre

- Les modifications locales du titre du défilé des rubriques (`eg-marquee__head`), déjà présentes dans `ace.tsx` / `ace.css` avant la tâche, ne sont pas commitées ici.
