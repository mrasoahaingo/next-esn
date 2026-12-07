---
phase: quick
plan: 261207-tc2
status: complete
date: 2026-12-07
commits: [8051b81, c77ed8a]
---

# Quick 261207-tc2 — Aperçu du héros dès l'hydratation, landing sans variantes connecté : résumé

## Fait

1. **La fenêtre du héros entre dès l'hydratation** (8051b81, `hero-stage.tsx`, `hero-stage.css`). Au montage, deux images après que la scène a quitté son poster : la relecture revient à l'analyse (`restart`), puis `data-live` lance le fondu. Le script ne refait l'ouverture que si elle n'a pas eu lieu et n'attend que le reste des 1,4 s de lecture (400 ms au moins). Le seuil de départ de la démo (un quart de la scène à l'écran) est **gardé** : le baisser ne changeait plus rien à l'apparition et aurait fait jouer la démo sous la ligne de flottaison sur un écran bas.
2. **Une seule version de la landing** (c77ed8a, `landing.tsx`). Les quatre `AuthSwitch` de la page (bouton du héros, « Sans carte bancaire. », appel final, liens du pied de page) sont remplacés par la variante déconnectée : plus de contenu qui change une fois Clerk chargé. Le header (`landing-nav.tsx` : bouton et menu mobile) garde sa bascule. La 404 (`app/not-found.tsx`) garde la sienne (hors landing).

## Mesures (build de production, Chrome + Metal, local)

Navigation → fenêtre entièrement visible :

| Écran | Part de la scène à l'écran | Avant | Après |
|---|---|---|---|
| 1440×900 | 41 % | 1,77 s | 1,85 s |
| 1440×800 | 27 % | 1,82 s | 1,81 s |
| 1280×720 | 16 % | 3,63 s (repli CSS) | 1,72 s |

La démo joue toujours ses temps (citation → referme → e-mails → générer → sortie) ; en 1280×720, elle attend qu'on défile, comme avant.

## Reste

Le plancher est l'hydratation de toute la page (~1,3 s en local, davantage sur un vrai réseau) : pour une fenêtre visible dès la première peinture, il faudrait rendre côté serveur la relecture vierge au lieu du poster (option écartée pour l'instant), ou alléger le JS de la landing.
