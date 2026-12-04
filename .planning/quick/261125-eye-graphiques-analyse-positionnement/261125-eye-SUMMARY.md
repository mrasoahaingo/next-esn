---
phase: quick
plan: 261125-eye
subsystem: ui
tags: [recharts, radar, bar-chart, next-dynamic, vitest, positionnement, design-system]

# Dependency graph
requires:
  - phase: refonte-app-ui (PR #10)
    provides: panneau « Lecture du matching » (MatchingReadout + helpers matching-readout.ts), Panel/StatusBadge, jetons success/warning, ChartContainer shadcn
provides:
  - Helpers purs relevanceToScore, truncateLabel, groupSkillsByCategory, buildExperienceBars (+ RADAR_MIN_SKILLS, RADAR_LABEL_MAX, BAR_LABEL_MAX) testés en vitest
  - MatchingCharts.tsx : un radar recharts primary par catégorie ≥ 3 compétences (liste à pastilles sinon) et bar chart horizontal des expériences coloré par statut
  - MatchingReadout.tsx : barres de couverture inchangées puis MatchingCharts chargé en next/dynamic, export et props inchangés
affects: [positionnement, lecture-du-matching, graphiques, design-system]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Graphique lourd (recharts) découpé en sous-composant chargé par next/dynamic depuis le panneau importé statiquement par page.tsx"
    - "Données de graphique préparées par des helpers purs sans React ni recharts, testables sans jsdom"
    - "Comparateur de catégories partagé (compareCategories) pour aligner l'ordre des barres de couverture et des radars"
    - "Une teinte par graphique : radars en var(--primary) ; les trois statuts (success / warning / destructive) seulement quand ils signifient quelque chose (pertinence des expériences)"

key-files:
  created:
    - app/review/[id]/positioning/[positioningId]/components/MatchingCharts.tsx
  modified:
    - app/review/[id]/positioning/[positioningId]/components/matching-readout.ts
    - app/review/[id]/positioning/[positioningId]/components/matching-readout.test.ts
    - app/review/[id]/positioning/[positioningId]/components/MatchingReadout.tsx

key-decisions:
  - "Task 1 livrée en un seul commit feat (tests + helpers) comme demandé par le plan, après un RED constaté (16 échecs) puis un GREEN (47/47)"
  - "Les radars portent aussi role=img + aria-label (« Backend : 1 forte sur 3 ») : le plan ne l'exigeait que pour le bar chart, c'est la même ligne de code"
  - "Clés React des points de liste et des Cell suffixées par l'index : deux compétences ou expériences peuvent porter le même nom dans une sortie LLM"

patterns-established:
  - "SubHeading interne à un PanelBody : h3 text-xs font-semibold + compteur mono, sans bandeau bg-panel-soft (dupliqué en 6 lignes plutôt qu'exporté depuis le fichier chargé en dynamic)"

requirements-completed: [QUICK-261125-eye]

# Metrics
duration: 6min
completed: 2026-11-25
---

# Quick 261125-eye : Graphiques de l'analyse de positionnement Summary

**Radars recharts `primary` par catégorie de compétence et bar chart des expériences coloré success / warning / destructive, remis sous les barres de couverture du panneau « Lecture du matching » via `next/dynamic`, avec quatre helpers purs testés.**

## Performance

- **Duration:** 6 min
- **Started:** 2026-11-25T09:52:00Z
- **Completed:** 2026-11-25T09:57:20Z
- **Tasks:** 2
- **Files modified:** 4 (1 créé, 3 modifiés)

## Accomplishments

- `matching-readout.ts` gagne `relevanceToScore` (100 / 60 / 20, 0 si inconnu), `truncateLabel` (trim + ellipse, jamais plus de `maxLen` caractères), `groupSkillsByCategory` (même ordre que `computeCategoryCoverage` grâce au comparateur partagé `compareCategories`, `hasRadar` dès 3 compétences, libellés d'axe à 18 caractères) et `buildExperienceBars` (une barre par expérience, `fill` par jeton CSS de statut) — 16 nouveaux tests vitest, 47/47 verts.
- `MatchingCharts.tsx` : colonne (pas de grille) d'un radar par catégorie ≥ 3 compétences — `PolarRadiusAxis domain={[0, 100]}` fixe, trait et remplissage `var(--primary)` à 0,2, info-bulle avec le nom complet — ou liste à pastilles `StatusBadge` sinon ; puis bar chart horizontal « Pertinence des expériences » avec `<Cell fill={bar.fill}>` par statut, ticks mono 11 px tronqués à 25 caractères, hauteur `max(96, N × 28 + 16)`, `role="img"` + `aria-label` comptant fortes / moyennes / faibles, légende à trois points `bg-success` / `bg-warning` / `bg-destructive`.
- `MatchingReadout.tsx` conserve `({ analysis, isAnalyzing })` et `page.tsx` n'est pas touché : les `CoverageBar` restent les premières sous un sous-titre « Couverture par catégorie », puis `MatchingCharts` chargé en `next/dynamic` avec un `ChartsSkeleton` calme ; squelette d'analyse et message vide inchangés ; description du `PanelHeader` et JSDoc mis à jour.

## Task Commits

Each task was committed atomically:

1. **Task 1 : helpers purs des graphiques, testés** - `3833aee` (feat — tests + helpers, TDD RED → GREEN)
2. **Task 2 : sous-composant MatchingCharts et intégration dans le panneau** - `3466a79` (feat)

**Plan metadata:** commit docs pris en charge par l'orchestrateur (SUMMARY, STATE non commités ici).

## TDD Gate Compliance

RED observé avant implémentation : 16 nouveaux tests en échec (`buildExperienceBars is not a function`, etc.), 31 existants verts. GREEN : 47/47. Le plan demandait explicitement **un seul commit `feat`** pour la tâche 1 (tests + helpers), donc pas de commit `test(...)` séparé ; aucun refactor nécessaire au-delà de l'extraction de `compareCategories` prévue par le plan.

## Files Created/Modified

- `app/review/[id]/positioning/[positioningId]/components/matching-readout.ts` - helpers purs des radars et du bar chart ; `computeCategoryCoverage` passe par le comparateur partagé `compareCategories` (comportement identique) ; toujours sans React ni recharts
- `app/review/[id]/positioning/[positioningId]/components/matching-readout.test.ts` - 16 tests ajoutés (`relevanceToScore`, `truncateLabel`, `groupSkillsByCategory`, `buildExperienceBars`), libellés en français
- `app/review/[id]/positioning/[positioningId]/components/MatchingCharts.tsx` - radars par catégorie, liste de repli, bar chart des expériences, légende ; export unique `MatchingCharts`
- `app/review/[id]/positioning/[positioningId]/components/MatchingReadout.tsx` - `useMemo` des groupes et barres, `SubHeading` local, `MatchingCharts` en `next/dynamic` sous les `CoverageBar` inchangés

## Decisions Made

- Un seul commit pour la tâche 1 (tests + helpers), conformément au plan, plutôt que le découpage test/feat générique du flux TDD.
- `role="img"` + `aria-label` ajoutés aussi sur chaque radar (« Backend : 1 forte sur 3 »), par cohérence avec le bar chart et les `CoverageBar`.
- Clés React suffixées par l'index pour les points de la liste de repli et les `Cell` (noms LLM potentiellement dupliqués).
- `labelFormatter` typé explicitement (`TooltipPayload = ReadonlyArray<{ payload?: { skill?: string; experience?: string } }> | undefined`) comme le plan le permettait, pour ne pas dépendre du `any` de recharts.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- `npm run lint` sort en erreur (426 erreurs, 506 avertissements) mais **aucune n'est dans l'app ni dans les fichiers touchés** : elles viennent de `.claude/get-shit-done/bin/*.cjs`, `.cursor/get-shit-done/bin/*.cjs`, `.claude/hooks/*` et `.taste-skill/chrome-check/**` (préexistant, hors périmètre). `npx eslint` sur les quatre fichiers du plan : « No issues found ». Consigné dans `deferred-items.md` avec une piste (`ignores` dans `eslint.config.mjs`).

## Verification

- `npx vitest run app/review` : 5 fichiers, 47/47 tests verts.
- `npx tsc --noEmit` : exit 0.
- `npx eslint` sur les 4 fichiers touchés : 0 problème (`npm run lint` global en échec pour des raisons préexistantes, voir ci-dessus).
- Grep des interdits DESIGN.md (`glass-panel|neon|violet|amber-|hex|rounded-2xl|text-[10px]|grid-cols|Card`) sur `MatchingCharts.tsx` + `MatchingReadout.tsx` : 0.
- `grep -c '<Cell'` → 1 ; `grep -c 'dynamic('` → 1 ; `page.tsx` sans diff depuis `c7fe35d`.
- Les deux commits portent le trailer `Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>`.
- **Reste à faire à la main** (human-check du plan, non bloquant) : ouvrir un positionnement analysé (`/review/[id]/positioning/[positioningId]`, étape 1) en thème clair et sombre pour vérifier l'ordre barres → radars → expériences, le squelette pendant l'analyse et le message vide sans analyse.

## Known Stubs

None — aucun placeholder ni donnée factice ; les deux sections de `MatchingCharts` ne rendent rien tant que les tableaux sont vides, et le composant retourne `null` sans données.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Le panneau « Lecture du matching » est complet ; aucune dépendance ajoutée (recharts 2.15.4 déjà présent).
- Piste hors périmètre : rendre `npm run lint` fiable en ignorant les dossiers d'outillage (voir `deferred-items.md`).

## Self-Check: PASSED

- FOUND: `app/review/[id]/positioning/[positioningId]/components/matching-readout.ts`
- FOUND: `app/review/[id]/positioning/[positioningId]/components/matching-readout.test.ts`
- FOUND: `app/review/[id]/positioning/[positioningId]/components/MatchingCharts.tsx`
- FOUND: `app/review/[id]/positioning/[positioningId]/components/MatchingReadout.tsx`
- FOUND: commit `3833aee`
- FOUND: commit `3466a79`

---
*Quick task: 261125-eye-graphiques-analyse-positionnement*
*Completed: 2026-11-25*

## Retouches après contrôle visuel (orchestrateur, commit ee9a511)

Vérifié dans le navigateur sur un positionnement réel (score 50, 7 compétences en 6 catégories, 5 expériences), thèmes clair et sombre :

- **Aucun radar n'apparaissait** : l'IA découpe en catégories de une ou deux compétences, donc aucune n'atteignait `RADAR_MIN_SKILLS`. Ajout de `selectRadarGroups` : si aucune catégorie n'a de radar mais que le total atteint le seuil, un seul radar « Toutes les compétences » remplace les listes (sous-titre « Radar des compétences »). Testé (3 cas).
- **Libellés d'expérience illisibles** : la troncature à 25 caractères donnait deux barres « Développeur back-end @ R… » identiques, en deux lignes coupées par recharts. Ajout de `splitExperienceLabel` (« Rôle @ Entreprise (dates) » → rôle / « Entreprise · 2021 → 2023 ») et d'un tick SVG sur deux lignes (`ExperienceTick`), axe Y à 184 px, lignes de 36 px. Testé (5 cas).
- Description du panneau raccourcie.

Vérification après retouches : vitest 55/55, `tsc --noEmit` 0, eslint 0 sur le dossier des composants. Capture : panneau complet en sombre, barres vert / ambre / rouge par statut, radar azur.
