---
phase: quick
plan: 261125-g9f
subsystem: positionnement / lecture du matching
tags: [ui, design-system, recharts, svg, vitest]
requires:
  - lib/utils/cv-date-years.ts (extractYearMonthsFromDateString)
  - lib/utils/score-tone.ts (scoreTone, scoreToneText)
  - components/ui/tooltip.tsx (Base UI, TooltipProvider monté dans app/layout.tsx)
provides:
  - parseExperiencePeriod, buildExperienceTimeline, buildCategoryDots, RELEVANCE_FILL (matching-readout.ts)
  - gaugeArcPath, confidenceToPercent, scoreGaugeFill, SCORE_GAUGE (lib/utils/score-gauge.ts)
  - ScoreGauge (composant), ExperienceTimeline HTML, radar à sommets colorés
affects:
  - app/review/[id]/positioning/[positioningId] (étape 1 : panneau « Lecture du matching » et panneau Score)
tech-stack:
  added: []
  patterns:
    - helpers purs testés sans jsdom, composants qui ne font que rendre
    - jetons de statut success / warning / destructive partout où une couleur dit un statut
    - frise temporelle en HTML pur (pas de recharts) avec repli sur le bar chart existant
key-files:
  created:
    - lib/utils/score-gauge.ts
    - lib/utils/score-gauge.test.ts
    - app/review/[id]/positioning/[positioningId]/components/ScoreGauge.tsx
  modified:
    - app/review/[id]/positioning/[positioningId]/components/matching-readout.ts
    - app/review/[id]/positioning/[positioningId]/components/matching-readout.test.ts
    - app/review/[id]/positioning/[positioningId]/components/MatchingReadout.tsx
    - app/review/[id]/positioning/[positioningId]/components/MatchingCharts.tsx
    - app/review/[id]/positioning/[positioningId]/components/AnalysisView.tsx
decisions:
  - Fort / Partiel / Manquant sont des statuts : couleurs success / warning / destructive dans tout le panneau (pastilles, sommets du radar, frise, légende) ; le polygone du radar reste primary
  - La frise ne s'affiche que si toutes les périodes se lisent ; sinon le bar chart existant, sans mélange
  - Les catégories sous RADAR_MIN_SKILLS se lisent dans la grille de pastilles, plus dans une liste de repli
  - Le sommet du radar lit props.payload.payload (recharts enveloppe la donnée dans le point calculé)
metrics:
  duration: "~20 min"
  completed: 2026-11-25
  tasks: 3
  commits: 3
  tests_added: 17
---

# Quick 261125-g9f : Lecture du matching v3 Summary

Panneau « Lecture du matching » passé au vocabulaire de statut (`success` / `warning` / `destructive`) : pastilles par catégorie avec info-bulle à la place des barres en trois bleus, sommets de radar colorés par statut, frise temporelle HTML des expériences (repli sur le bar chart), et jauge de score en demi-anneau SVG avec arc de fiabilité dans le panneau Score.

## Commits

| Tâche | Commit | Contenu |
| --- | --- | --- |
| 1 — helpers purs testés | `a02495d` | `matching-readout.ts` (RELEVANCE_FILL, splitExperienceParts, parseExperiencePeriod, buildExperienceTimeline, buildCategoryDots) + `lib/utils/score-gauge.ts` (SCORE_GAUGE, gaugeArcPath, confidenceToPercent, scoreGaugeFill) + 17 tests |
| 2 — panneau par statut | `f927f4e` | `MatchingReadout.tsx` (grille de pastilles, légende en carrés) + `MatchingCharts.tsx` (sommets colorés, `ExperienceTimeline`, repli bar chart, liste de repli supprimée) |
| 3 — jauge de score | `b75b352` | `ScoreGauge.tsx` (3 `<path>` conditionnels) branché dans `AnalysisView.tsx` à la place du chiffre nu |

Chaque commit porte le trailer `Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>`. Aucun fichier hors périmètre stagé (`supabase/.temp/cli-latest`, `PRODUCT.md`, `pnpm-workspace.yaml` laissés tels quels).

## Vérifications exécutées

- `npx vitest run app/review lib/utils` : 155 tests verts (138 avant + 17 nouveaux : 11 dans `matching-readout.test.ts`, 6 dans `score-gauge.test.ts`). RED constaté avant GREEN (11 échecs + 1 fichier non importable).
- `npx tsc --noEmit` : exit 0 après chaque tâche.
- `npx eslint` sur les 8 fichiers touchés : 0 problème (le `npm run lint` global reste rouge à cause de `.claude/**`, hors périmètre).
- grep des interdits (`glass-panel|neon|violet|amber-|#hex|rounded-2xl|text-[10px]`, plus `primary/60|primary/30|SkillCategoryList|grid-cols` pour la tâche 2) : 0 ligne sur les 8 fichiers.
- `page.tsx` du positionnement : aucun diff depuis `5e84b50`.
- Serveur de dev sur :3100 toujours vivant (HTTP 200) ; les vérifications visuelles (`human-check` des tâches 2 et 3) restent à faire par l'utilisateur :
  - étape 1 d'un positionnement analysé, en clair et en sombre : pastilles vert / ambre / rouge avec info-bulle, pourcentage à droite, radar azur à sommets colorés, frise avec règle d'années (ou bar chart si une date est illisible), légende en carrés, squelette pendant l'analyse, message vide sans analyse ;
  - panneau Score : demi-anneau avec piste grise, progression colorée, chiffre mono centré en bas, arc fin extérieur selon la fiabilité, piste seule avec « — » pendant le calcul.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Sommet du radar : la pertinence est à `payload.payload`, pas à `payload`**
- **Found during:** Task 2
- **Issue:** Le plan prévoyait `RELEVANCE_FILL[props.payload?.relevance ?? 'missing']`. Vérifié dans `node_modules/recharts/es6/polar/Radar.js` (`renderDots` : `payload: entry` où `entry` est le point calculé `{ x, y, cx, cy, angle, radius, value, name, payload: donnée }`) : avec la lecture du plan tous les sommets seraient tombés sur `'missing'` (rouge).
- **Fix:** `renderRadarDot` typé `{ cx?, cy?, index?, payload?: { payload?: RadarPoint } }` et lit `props.payload?.payload?.relevance`. JSDoc explicative sur place.
- **Files modified:** `MatchingCharts.tsx`
- **Commit:** `f927f4e`

**2. [Rule 3 - Blocking] Alias du type `ExperienceTimeline` dans `MatchingCharts.tsx`**
- **Found during:** Task 2
- **Issue:** Le plan nomme à la fois le composant et le type `ExperienceTimeline` dans le même module ; l'import du type entrerait en conflit avec la déclaration locale de la fonction.
- **Fix:** `import { type ExperienceTimeline as ExperienceTimelineData }` ; le composant garde le nom `ExperienceTimeline` demandé.
- **Files modified:** `MatchingCharts.tsx`
- **Commit:** `f927f4e`

### Ajustements mineurs (hors règles)

- **Sous-titre du bloc radar** : le plan donne « Compétences par catégorie » à la grille de pastilles (nouveau) alors que le bloc des radars portait déjà ce même titre. Pour ne pas avoir deux `h3` identiques dans le panneau, le bloc des radars s'intitule « Radar par catégorie » (le cas global reste « Radar des compétences »).
- **Squelette du panneau** : la ligne de squelette passe de `h-2 rounded-full` (ancienne barre) à `h-3 rounded-sm` pour ressembler à la ligne de pastilles.
- **Test de largeur minimale** : fixture `'(Mars 2010 → Mars 2010)'` (un mois explicite) plutôt que `'(Mars 2010)'`, qui par spécification couvre mars → décembre.

## Threat model

T-g9f-01 (chaînes LLM dans le DOM) : respecté — `skill`, `experience`, `description` ne sont rendus que comme texte React ou attributs `aria-label` ; les `style` inline ne reçoivent que `leftPercent` / `widthPercent` (nombres calculés, arrondis) et `row.fill` issu de `RELEVANCE_FILL` (jetons `var(--…)`). Aucun `dangerouslySetInnerHTML`, aucune dépendance ajoutée.

## Known Stubs

Aucun.

## Pour l'orchestrateur

- STATE.md non modifié par l'exécuteur (ligne à ajouter au tableau « Quick Tasks Completed » : `261125-g9f | Lecture du matching v3 : pastilles par statut, sommets de radar, frise des expériences, jauge de score | 2026-11-25 | b75b352`).
- `gsd-sdk` absent : `state.*` non exécutés.

## Self-Check: PASSED

8 fichiers présents, 3 commits (`a02495d`, `f927f4e`, `b75b352`) vérifiés dans `git log`.
