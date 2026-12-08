---
phase: quick
plan: 261208-q2s
status: complete
date: 2026-12-08
commits: [755f171, 53fda9e, 6e99e8e, 13c4278]
---

# Quick 261208-q2s — Chargement des pages : résumé

- **Session côté serveur** (6e99e8e) : routes rangées en `app/(site)` (landing, connexion, inscription ; Clerk
  statique, sans coque) et `app/(app)` (pages de l'app ; `ClerkProvider dynamic` + coque), sous le même layout
  racine. Fournisseurs communs : `components/root-providers.tsx`. 404 d'un chemin inconnu : ses propres
  fournisseurs ; `notFound()` et erreurs de l'app : dans la coque (`(app)/not-found.tsx`, `(app)/error.tsx`).
  `next build` : `/` et `/_not-found` restent statiques (○), les pages de l'app passent en rendu serveur (ƒ).
- **Listes allégées** (755f171) : `/api/candidates`, `/api/positioning` (GET), `/api/missions` ne lisent que les
  chemins JSON affichés et rendent la forme d'origine réduite (`lib/utils/list-payloads.ts`, testé).
- **Positionnement** (53fda9e) : `template-config` dès l'arrivée ; aperçu PDF d'origine dès que le candidat est là ;
  `useAutoSave` avec `prime()` (valeurs chargées = déjà enregistrées) : plus de PATCH à l'ouverture, et les champs
  modifiés dans la même seconde partent ensemble (avant, seul le dernier partait).
- **Tiptap** (13c4278) : `NewMissionDialog` chargé par `next/dynamic` à la première ouverture. La landing ne charge
  plus ni Tiptap ni la coque (conséquence du groupe `(site)`).

## Mesures (dev :3100, navigateur Orca, org Himeo, médiane de 3 chargements, avant = 761b1cd)

| Page | 1ʳᵉ requête API | Données complètes | JSON reçu |
|---|---|---|---|
| Tableau de bord | 672 → 402 ms | 884 → 749 ms | 375 → 218 Ko |
| CVs | 617 → 423 ms | 898 → 610 ms | 203 → 21 Ko |
| Missions | 659 → 450 ms | 845 → 745 ms | 203 → 21 Ko |
| Positionnement | 713 → 413 ms | 1 993 → 1 021 ms | 283 → 108 Ko |

Avant, la 1ʳᵉ requête partait ~50 ms après la réponse de Clerk `/v1/client` ; maintenant avant elle. TTFB en dev
~60 → ~100 ms (rendu serveur de la coque). Journal serveur : 4 `PATCH /api/positioning/:id` pendant les chargements
avant, aucun après. Landing : 0 morceau Tiptap, 0 morceau de coque, 0 appel API ; navigation landing → app sans
perte de session ; dialogue « Nouvelle mission » ouvert, Tiptap chargé à ce moment-là.

tsc, ESLint (0 erreur), Vitest 415/415, `next build` OK.

## Reste

- `/api/dashboard` (198 Ko) lit encore tout `extracted_data` et `analysis` pour ses agrégats.
- En dev, la page de positionnement s'hydrate ~100–300 ms après la coque (sous la frontière `loading.tsx`).
- Non contrôlé en prod (déploiement non demandé) : le gain y sera plus grand, clerk-js n'étant pas toujours en cache.
