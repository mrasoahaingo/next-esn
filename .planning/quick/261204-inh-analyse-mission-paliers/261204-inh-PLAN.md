---
phase: quick
plan: 261204-inh
type: execute
wave: 1
depends_on: [261204-i5q]
autonomous: true
requirements: [QUICK-261204-inh]
files_modified:
  - components/app/resolved.tsx
  - app/review/[id]/page.tsx
  - components/missions/mission-format.ts
  - components/missions/mission-format.test.ts
  - components/mission-job-analysis.tsx
  - components/missions/mission-synthesis-panel.tsx
  - components/missions/use-mission-job-analysis.ts
  - DESIGN.md
must_haves:
  truths:
    - "Pendant l'analyse d'une fiche, le tableau des points clés a sa géométrie dès le départ (en-tête réel, lignes en barres avec leur rang) ; chaque point qui arrive monte en fondu à sa place, sa pastille de palier se pose un temps après son texte, et les lignes glissent vers leur rang quand l'ordre change"
    - "La synthèse a ses sections dès le départ (niveau attendu, résumé, mots-clés, à clarifier) en squelettes à la géométrie du contenu ; le niveau attendu et les questions à clarifier se résolvent à leur place, les questions marquées « ? » en mono"
    - "Transform et opacité seulement, 220 ms, rien en mouvement réduit ; aucune pièce du kit stageshow ; aucun mot inventé (paliers et libellés de lib/schema.ts et mission-format.ts) ; tsc, eslint, vitest propres"
  artifacts:
    - path: "components/app/resolved.tsx"
      provides: "RISE et Resolved partagés (fiche CV, mission)"
    - path: "components/missions/mission-format.ts"
      provides: "groupKeyPointsByCategory, pur et testé"
  key_links:
    - from: "components/mission-job-analysis.tsx"
      to: "lib/hooks/useFlipRows"
      via: "tbody ref + data-flip-key sur chaque ligne (points et catégories)"
---

# Quick 261204-inh — Analyse de mission en paliers : la visite 02 reprise dans l'établi

Cinquième étape du report (DESIGN.md « Des scènes à l'établi »), validée par l'utilisateur le 2026-12-04 : « continue avec l'analyse de mission (visite 02) ». Scène de référence : `components/landing/stage/mission-stage.tsx` (golds `panel-annotation`, `choreography`, `loading`).

## Tâches

1. **Partagé** : `components/app/resolved.tsx` (`RISE`, `Resolved`) sorti de la page de la fiche ; `groupKeyPointsByCategory` sorti de `MissionJobAnalysis` dans `mission-format.ts`, testé.
2. **Points clés** (`components/mission-job-analysis.tsx`) : squelette à la géométrie du tableau (en-tête réel, rangs « #1 »… en mono, barres du libellé et du rôle, pastille vide) ; pendant le flux, chaque ligne monte en fondu à son arrivée, la pastille de palier est une pastille vide tant que `requirementTier` n'est pas là, puis le badge se pose ; `useFlipRows` sur le `tbody` (points et en-têtes de catégorie).
3. **Synthèse** (`mission-synthesis-panel.tsx`, `use-mission-job-analysis.ts`) : pendant le flux, les sections existent dès le départ (niveau attendu : pastille et ligne ; résumé : lignes ; mots-clés : puces ; à clarifier : lignes marquées « ? ») et se résolvent à leur place ; les listes obligatoires ne sont plus comblées pendant le flux (le repli n'arrive qu'à la fin). Contrôle visuel sur une page d'aperçu temporaire (supprimée). DESIGN.md : historique r35, « Signes de vie », table de report.
