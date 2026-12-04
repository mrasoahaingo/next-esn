---
phase: quick
plan: 261125-eye
type: execute
wave: 1
depends_on: []
autonomous: true
requirements: [QUICK-261125-eye]
files_modified:
  - app/review/[id]/positioning/[positioningId]/components/matching-readout.ts
  - app/review/[id]/positioning/[positioningId]/components/matching-readout.test.ts
  - app/review/[id]/positioning/[positioningId]/components/MatchingCharts.tsx
  - app/review/[id]/positioning/[positioningId]/components/MatchingReadout.tsx
must_haves:
  truths:
    - "Dans le panneau « Lecture du matching », après une analyse, l'utilisateur voit d'abord les barres de couverture par catégorie (inchangées), puis un radar par catégorie de compétence (≥ 3 compétences) ou une liste à pastilles (< 3), puis un bar chart horizontal « Pertinence des expériences »"
    - "Chaque radar est en une seule teinte `primary` (trait `var(--primary)`, remplissage `var(--primary)` à 0,2) ; les catégories se distinguent par leur titre, jamais par la couleur"
    - "Chaque barre d'expérience est colorée par son statut : high → `var(--success)`, medium → `var(--warning)`, low → `var(--destructive)` ; le libellé en axe Y est tronqué à 25 caractères, en mono 11 px"
    - "Pendant l'analyse sans données, le squelette existant s'affiche ; sans analyse, le message vide existant s'affiche ; l'export et les props de `MatchingReadout` ne changent pas"
    - "Aucun `glass-panel`, `neon`, `violet`, `amber-*`, hex en dur, Card ni grille de radars dans les fichiers touchés"
  artifacts:
    - path: "app/review/[id]/positioning/[positioningId]/components/matching-readout.ts"
      provides: "Helpers purs relevanceToScore, truncateLabel, groupSkillsByCategory, buildExperienceBars"
      exports: ["relevanceToScore", "truncateLabel", "groupSkillsByCategory", "buildExperienceBars", "RADAR_MIN_SKILLS"]
    - path: "app/review/[id]/positioning/[positioningId]/components/matching-readout.test.ts"
      provides: "Tests vitest des quatre nouveaux helpers"
      contains: "buildExperienceBars"
    - path: "app/review/[id]/positioning/[positioningId]/components/MatchingCharts.tsx"
      provides: "Radars par catégorie (recharts) + liste de repli + bar chart des expériences"
      exports: ["MatchingCharts"]
    - path: "app/review/[id]/positioning/[positioningId]/components/MatchingReadout.tsx"
      provides: "Panneau enrichi : CoverageBar existants puis MatchingCharts chargé en next/dynamic"
      contains: "MatchingCharts"
  key_links:
    - from: "app/review/[id]/positioning/[positioningId]/components/MatchingReadout.tsx"
      to: "./MatchingCharts"
      via: "next/dynamic"
      pattern: "dynamic\\("
    - from: "app/review/[id]/positioning/[positioningId]/components/MatchingCharts.tsx"
      to: "./matching-readout"
      via: "import des helpers purs"
      pattern: "groupSkillsByCategory|buildExperienceBars"
    - from: "app/review/[id]/positioning/[positioningId]/components/MatchingCharts.tsx"
      to: "recharts Cell"
      via: "fill par statut"
      pattern: "<Cell"
---

<objective>
Réhabiliter les graphiques de l'analyse de positionnement dans le système DESIGN.md. La refonte a supprimé
`AnalysisCharts.tsx` (palette huit couleurs, `glass-panel`, `neon`/`violet`) et l'a remplacé par un panneau
« Lecture du matching » qui ne montre que des barres de couverture par catégorie. On remet, sous ces barres :

1. un radar recharts par catégorie de compétence (≥ 3 compétences, sinon liste texte à pastilles), en une seule
   teinte `primary` déclinée par clarté ;
2. un bar chart horizontal « Pertinence des expériences », une barre par expérience, colorée par statut
   `success` / `warning` / `destructive`.

Purpose : l'utilisateur retrouve la lecture visuelle qu'il avait avant la refonte, sans réintroduire les tics
interdits par DESIGN.md (§ « Ce qui disparaît » et § « Couleurs » → ligne « Graphiques »).

Output : helpers purs testés dans `matching-readout.ts`, un sous-composant `MatchingCharts.tsx` (recharts) chargé
en `next/dynamic` depuis `MatchingReadout.tsx`, dont la signature exportée (`analysis`, `isAnalyzing`) ne change pas.
</objective>

<execution_context>
@/Users/mrasoahaingo/Projects/perso/next-esn/.claude/get-shit-done/workflows/execute-plan.md
@/Users/mrasoahaingo/Projects/perso/next-esn/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md
@DESIGN.md (§ « Ce qui disparaît » ~l. 335 et § « Couleurs » ~l. 350, ligne « Graphiques »)
@app/review/[id]/positioning/[positioningId]/components/MatchingReadout.tsx
@app/review/[id]/positioning/[positioningId]/components/matching-readout.ts
@app/review/[id]/positioning/[positioningId]/components/matching-readout.test.ts
@app/review/[id]/positioning/[positioningId]/components/relevance-badge.ts
@components/ui/chart.tsx
@components/dashboard/score-distribution-chart.tsx (modèle de style recharts conforme)
@components/app/panel.tsx
@components/app/status-badge.tsx

<interfaces>
<!-- Contrats existants à utiliser tels quels. Pas d'exploration nécessaire. -->

From lib/schema.ts (PositioningAnalysis) :
```typescript
skillMatches: Array<{ skill: string; category: string; relevance: 'strong' | 'partial' | 'missing'; comment: string; note: string; keyPointId?: string; evidenceQuote?: string }>
experienceRelevance: Array<{ experience: string; relevance: 'high' | 'medium' | 'low'; comment: string; note: string }>
```
`MatchingReadout` reçoit `analysis: Partial<PositioningAnalysis> | null` : les tableaux peuvent être absents ou
partiellement remplis pendant le streaming (éléments `Partial`).

From ./matching-readout.ts :
```typescript
export type SkillRelevance = 'strong' | 'partial' | 'missing';
export type ReadoutSkill = { skill?: string; category?: string; relevance?: string };
export type CategoryCoverage = { category: string; strong: number; partial: number; missing: number; total: number; coveragePercent: number };
export const DEFAULT_SKILL_CATEGORY = 'Autres';
export function normalizeRelevance(relevance: string | undefined): SkillRelevance | null; // strong/high, partial/medium, missing/low
export function computeCategoryCoverage(skills: ReadonlyArray<ReadoutSkill>): CategoryCoverage[]; // tri : total desc, puis localeCompare 'fr'
export function countStrongSkills(skills: ReadonlyArray<ReadoutSkill>): { strong: number; total: number };
```

From ./relevance-badge.ts :
```typescript
export type RelevanceBadge = { label: string; tone: StatusTone };
export function skillRelevanceBadge(relevance: string | undefined): RelevanceBadge | null;      // Fort / Partiel / Manquant
export function experienceRelevanceBadge(relevance: string | undefined): RelevanceBadge | null; // Forte / Moyenne / Faible
export function formatStrongSkillsCount({ strong, total }): string | null;                      // « 3 fortes sur 5 »
```

From components/app/status-badge.tsx :
```typescript
export type StatusTone = 'ok' | 'warn' | 'err' | 'info' | 'neutral';
export function StatusBadge(props: ComponentProps<'span'> & { tone?: StatusTone; pulse?: boolean }): JSX.Element;
```

From components/ui/chart.tsx :
```typescript
export type ChartConfig = { [k: string]: { label?: ReactNode; icon?: ComponentType } & ({ color?: string } | { theme: Record<'light'|'dark', string> }) };
export function ChartContainer(props: ComponentProps<'div'> & { config: ChartConfig; children }): JSX.Element; // classe par défaut `aspect-video`, expose `--color-<key>`
export const ChartTooltip = RechartsPrimitive.Tooltip;
export function ChartTooltipContent(props: { hideIndicator?: boolean; hideLabel?: boolean; labelFormatter?; formatter?; ... });
```

Modèle de style recharts conforme (components/dashboard/score-distribution-chart.tsx) :
- `ChartContainer config={{ count: { label: '…', color: 'var(--primary)' } }} className="h-[150px] w-full"`
- `BarChart layout="vertical" margin={{ left: 0, right: 12, top: 4, bottom: 4 }}`
- `YAxis type="category" tick={{ fontSize: 12, fill: 'var(--muted-foreground)', fontFamily: 'var(--font-mono)' }} axisLine={false} tickLine={false}`
- `ChartTooltip cursor={false} content={<ChartTooltipContent hideIndicator />}`
- `Bar radius={[0, 4, 4, 0]} barSize={16} isAnimationActive={false}`

Modèle `next/dynamic` déjà dans le dossier (EmailsGenerationStep.tsx l. 27) :
```typescript
const EmailEditor = dynamic(() => import('./EmailEditor').then((m) => m.EmailEditor), { loading: () => <EmailSkeleton label="…" /> });
```

Sous-titre interne à un panneau déjà utilisé dans le dossier (QuestionsPanel.tsx `ColumnHeading`) :
`<h3 className="text-xs font-semibold text-foreground">` + `<span className="font-mono text-xs tabular-nums text-muted-foreground">{count}</span>`.
</interfaces>
</context>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1 : helpers purs des graphiques, testés</name>
  <files>app/review/[id]/positioning/[positioningId]/components/matching-readout.ts, app/review/[id]/positioning/[positioningId]/components/matching-readout.test.ts</files>
  <behavior>
    RED d'abord : ajouter les `describe` ci-dessous à `matching-readout.test.ts` (même style que l'existant, libellés en français), lancer `npx vitest run app/review` et constater l'échec, puis implémenter.

    - `relevanceToScore` : 'strong' et 'high' → 100 ; 'partial' et 'medium' → 60 ; 'missing' et 'low' → 20 ; `undefined`, '' et 'maybe' → 0.
    - `truncateLabel` : `undefined` → '' ; '  Java  ' → 'Java' (trim) ; une chaîne de 25 caractères exactement → inchangée ; une chaîne de 40 caractères → longueur 25, se termine par '…' (donc 24 caractères + '…', espace final avant l'ellipse retiré) ; `truncateLabel('Kubernetes avancé', 10)` → 'Kubernete…'.
    - `groupSkillsByCategory` :
      - regroupe par catégorie dans le MÊME ordre que `computeCategoryCoverage` (total décroissant puis alphabétique 'fr'), un groupe = `{ category, points, strong, total, hasRadar }` ;
      - `points[i]` = `{ skill: nom complet, label: truncateLabel(skill, RADAR_LABEL_MAX = 18), score: relevanceToScore, relevance: niveau normalisé }` ;
      - `hasRadar` vaut `true` ssi `total >= RADAR_MIN_SKILLS` (= 3) ; une catégorie à 2 compétences → `hasRadar: false` ;
      - catégorie vide ou blanche → `DEFAULT_SKILL_CATEGORY` ; pertinence inconnue ignorée ; compétence au nom vide/blanc ignorée ;
      - `[]` → `[]`.
    - `buildExperienceBars` :
      - une barre par expérience : `{ name: truncateLabel(experience, BAR_LABEL_MAX = 25), experience: nom complet, score: relevanceToScore, level: niveau normalisé, fill }` ;
      - `fill` : 'high' → 'var(--success)', 'medium' → 'var(--warning)', 'low' → 'var(--destructive)' ;
      - expérience sans pertinence reconnue ignorée ; expérience au nom vide/blanc ignorée ; `[]` → `[]` ; l'ordre d'entrée est conservé.
  </behavior>
  <action>
    Dans `matching-readout.ts`, après les fonctions existantes (ne rien modifier de l'existant ; `normalizeRelevance` et `computeCategoryCoverage` restent la source de vérité du regroupement et de l'ordre) ajouter et exporter :

    - `RADAR_MIN_SKILLS = 3`, `RADAR_LABEL_MAX = 18`, `BAR_LABEL_MAX = 25` (constantes `as const`).
    - `relevanceToScore(relevance: string | undefined): number` — passe par `normalizeRelevance` et mappe strong → 100, partial → 60, missing → 20, `null` → 0.
    - `truncateLabel(label: string | undefined, maxLen = BAR_LABEL_MAX): string` — trim, puis si la longueur dépasse `maxLen` : `slice(0, maxLen - 1).trimEnd() + '…'` (le résultat ne dépasse jamais `maxLen` caractères).
    - Types `RadarPoint = { skill: string; label: string; score: number; relevance: SkillRelevance }` et `SkillCategoryGroup = { category: string; points: RadarPoint[]; strong: number; total: number; hasRadar: boolean }`.
    - `groupSkillsByCategory(skills: ReadonlyArray<ReadoutSkill>): SkillCategoryGroup[]` — un seul passage avec une `Map`, mêmes règles de clé que `computeCategoryCoverage` (`category?.trim() || DEFAULT_SKILL_CATEGORY`), ignore les pertinences non normalisables et les `skill` blancs, puis trie avec le même comparateur (`b.total - a.total || a.category.localeCompare(b.category, 'fr')`). Extraire ce comparateur dans une fonction locale `compareCategories` partagée par les deux fonctions pour garantir l'alignement radars ↔ barres de couverture.
    - Type `ExperienceBar = { name: string; experience: string; score: number; level: SkillRelevance; fill: string }` et constante locale `EXPERIENCE_FILL: Record<SkillRelevance, string>` = `{ strong: 'var(--success)', partial: 'var(--warning)', missing: 'var(--destructive)' }`.
    - `buildExperienceBars(experiences: ReadonlyArray<{ experience?: string; relevance?: string }>): ExperienceBar[]`.

    Mettre à jour le commentaire d'en-tête du fichier (il décrit le panneau) pour mentionner les radars et le bar chart. Pas de dépendance à React ni à recharts dans ce fichier : il reste pur et testable sans jsdom.

    Commit : `feat(positionnement): helpers purs des radars et du graphique des expériences` (corps : une ligne par helper ; terminer par `Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>`).
  </action>
  <verify>
    <automated>cd /Users/mrasoahaingo/Projects/perso/next-esn && npx vitest run app/review && npx tsc --noEmit</automated>
  </verify>
  <done>Les quatre helpers et les constantes sont exportés ; tous les tests de `matching-readout.test.ts` (anciens et nouveaux) passent ; `tsc --noEmit` vert ; aucun import React/recharts dans `matching-readout.ts`.</done>
</task>

<task type="auto">
  <name>Task 2 : sous-composant MatchingCharts (radars + expériences) et intégration dans le panneau</name>
  <files>app/review/[id]/positioning/[positioningId]/components/MatchingCharts.tsx, app/review/[id]/positioning/[positioningId]/components/MatchingReadout.tsx</files>
  <action>
    **A. Créer `MatchingCharts.tsx`** (`'use client'`), qui importe depuis `recharts` : `RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, BarChart, Bar, Cell, XAxis, YAxis` ; depuis `@/components/ui/chart` : `ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig` ; `StatusBadge` ; `skillRelevanceBadge`, `formatStrongSkillsCount` depuis `./relevance-badge` ; les types `SkillCategoryGroup`, `ExperienceBar` depuis `./matching-readout`.

    Export unique : `export function MatchingCharts({ groups, bars }: { groups: SkillCategoryGroup[]; bars: ExperienceBar[] })`. Il rend, dans un `div className="flex flex-col gap-5"`, deux sections conditionnelles (rien si les deux tableaux sont vides) :

    1. **Section « Compétences par catégorie »** (si `groups.length > 0`) : un sous-titre `SubHeading` (helper local : `div flex items-center gap-2` contenant `h3 className="text-xs font-semibold text-foreground"` + un `span font-mono text-xs tabular-nums text-muted-foreground` pour le compteur, même style que `ColumnHeading` de QuestionsPanel mais sans bandeau `bg-panel-soft` ni bordure — on est dans le `PanelBody`). Puis une **colonne** (`ul className="flex flex-col gap-4"`, PAS de grille : « les radars en grille » sont interdits par DESIGN.md) avec un `li` par groupe :
       - en-tête du groupe : `h4 className="text-sm font-medium text-foreground"` avec `group.category` et, à droite en mono 12 px `text-muted-foreground`, `formatStrongSkillsCount({ strong: group.strong, total: group.total })` ;
       - si `group.hasRadar` : `SkillCategoryRadar` — `ChartContainer config={RADAR_CONFIG} className="aspect-auto h-[190px] w-full"` avec `RADAR_CONFIG: ChartConfig = { score: { label: 'Pertinence', color: 'var(--primary)' } }` ; `RadarChart data={group.points} margin={{ top: 8, right: 16, bottom: 8, left: 16 }}` ; `PolarGrid stroke="var(--border)"` ; `PolarAngleAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}` ; `PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false}` (OBLIGATOIRE : sans domaine fixe, une catégorie entièrement « partiel » s'étirerait à 100 %) ; `ChartTooltip content={<ChartTooltipContent hideIndicator labelFormatter={(_label, payload) => payload?.[0]?.payload?.skill ?? ''} />}` pour afficher le nom complet ; `Radar dataKey="score" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.2} strokeWidth={2} isAnimationActive={false} dot={false}`. Pas de couleur par catégorie : le titre distingue, pas la teinte.
       - sinon : `SkillCategoryList` — `ul className="flex flex-col gap-1.5"`, un `li flex items-center justify-between gap-3` par point : `span className="min-w-0 truncate text-sm text-foreground"` (nom complet) + `StatusBadge tone={badge.tone}` avec `badge = skillRelevanceBadge(point.relevance)` (ignorer si `null`).

    2. **Section « Pertinence des expériences »** (si `bars.length > 0`) : même `SubHeading` avec compteur `bars.length`, puis `ExperienceRelevanceChart` : `ChartContainer config={EXPERIENCE_CONFIG} className="aspect-auto w-full" style={{ height: Math.max(96, bars.length * 28 + 16) }}` avec `EXPERIENCE_CONFIG: ChartConfig = { score: { label: 'Pertinence', color: 'var(--primary)' } }` ; `BarChart data={bars} layout="vertical" margin={{ left: 0, right: 12, top: 4, bottom: 4 }}` ; `XAxis type="number" domain={[0, 100]} hide` ; `YAxis type="category" dataKey="name" width={150} interval={0} tick={{ fontSize: 11, fill: 'var(--muted-foreground)', fontFamily: 'var(--font-mono)' }} axisLine={false} tickLine={false}` ; `ChartTooltip cursor={false} content={<ChartTooltipContent hideIndicator labelFormatter={(_label, payload) => payload?.[0]?.payload?.experience ?? ''} />}` ; `Bar dataKey="score" radius={[0, 4, 4, 0]} barSize={14} isAnimationActive={false}` avec pour enfants `bars.map((b, i) => <Cell key={`${b.experience}-${i}`} fill={b.fill} />)`. Pas de `CartesianGrid`. Ajouter sur le conteneur `role="img"` et un `aria-label` du type « Pertinence des expériences : N fortes, M moyennes, K faibles » (compter par `level`). Sous le graphique, une légende `dl flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground` avec trois paires point (`bg-success`, `bg-warning`, `bg-destructive`, `h-2 w-4 rounded-full`) + libellé « Forte », « Moyenne », « Faible » (même structure que la légende existante du `PanelFooter`).

    Couleurs : uniquement `var(--primary)`, `var(--success)`, `var(--warning)`, `var(--destructive)`, `var(--border)`, `var(--muted-foreground)`, `var(--font-mono)` et les classes `bg-success` / `bg-warning` / `bg-destructive`. Interdit : `neon`, `violet`, `amber-*`, `glass-panel`, hex, `Card`, double cadre, `rounded-2xl`, textes sous 0,75 rem (donc `text-[10px]` interdit : les ticks sont à 11 px minimum). Pas de `Loader2` qui tourne.

    **B. Modifier `MatchingReadout.tsx`** sans changer son export ni ses props :
    - `import dynamic from 'next/dynamic'` et, au niveau module, `const MatchingCharts = dynamic(() => import('./MatchingCharts').then((m) => m.MatchingCharts), { loading: () => <ChartsSkeleton /> })` où `ChartsSkeleton` est un petit composant local : `div className="flex flex-col gap-3" aria-busy="true"` avec `Skeleton className="h-3.5 w-1/3 animate-none"` et `Skeleton className="h-[190px] w-full animate-none rounded-lg"` (même esprit que le squelette existant). Raison : recharts est lourd et `page.tsx` importe `MatchingReadout` statiquement ; le découpage se fait ici, dans le sous-composant, comme demandé.
    - Calculer en `useMemo` : `groups = groupSkillsByCategory(analysis?.skillMatches ?? [])` (dépendance `analysis?.skillMatches`) et `bars = buildExperienceBars(analysis?.experienceRelevance ?? [])` (dépendance `analysis?.experienceRelevance`).
    - Dans `PanelBody`, branche `rows.length > 0` : envelopper dans `div className="flex flex-col gap-5"` : d'abord un `SubHeading` « Couverture par catégorie » (même helper local que dans MatchingCharts : le dupliquer en 6 lignes plutôt que d'exporter depuis le fichier dynamique) suivi de la `ul` de `CoverageBar` existante **inchangée**, puis `<MatchingCharts groups={groups} bars={bars} />` (il ne rend rien s'il n'a pas de données).
    - Les branches `isAnalyzing` (squelette) et vide (« Les barres apparaîtront après l’analyse. ») restent telles quelles ; mettre à jour la `description` du `PanelHeader` en « Couverture des compétences par catégorie, radars par catégorie et pertinence des expériences. » et le commentaire JSDoc du composant (il affirme « Rien d'autre »).
    - Le `PanelFooter` avec la légende Fort / Partiel / Manquant reste tel quel.

    Après implémentation : lancer `npm run lint` et `npx tsc --noEmit` ; corriger tout avertissement introduit (types `payload` du `labelFormatter` : typer en `ReadonlyArray<{ payload?: { skill?: string; experience?: string } }> | undefined` si l'inférence recharts ne suffit pas). Puis exécuter le garde-fou grep ci-dessous (doit renvoyer 0).

    Commit : `feat(positionnement): radars par catégorie et pertinence des expériences dans la lecture du matching` (corps : trois lignes — radars en teinte primary, bar chart par statut, chargement dynamique de recharts ; terminer par `Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>`).
  </action>
  <verify>
    <automated>cd /Users/mrasoahaingo/Projects/perso/next-esn && npx tsc --noEmit && npm run lint && npx vitest run app/review && test "$(grep -v '^\s*//' 'app/review/[id]/positioning/[positioningId]/components/MatchingCharts.tsx' 'app/review/[id]/positioning/[positioningId]/components/MatchingReadout.tsx' | grep -c -E 'glass-panel|neon|violet|amber-|#[0-9a-fA-F]{3,6}\b|rounded-2xl|text-\[10px\]|grid-cols|Card')" = "0" && grep -c '<Cell' 'app/review/[id]/positioning/[positioningId]/components/MatchingCharts.tsx' && grep -c 'dynamic(' 'app/review/[id]/positioning/[positioningId]/components/MatchingReadout.tsx'</automated>
    <human-check>Ouvrir un positionnement analysé (`/review/[id]/positioning/[positioningId]`, étape 1). Dans « Lecture du matching » : barres de couverture en tête, puis un radar bleu `primary` par catégorie de ≥ 3 compétences (liste à pastilles sinon), puis les barres horizontales vert / orange / rouge des expériences avec libellés mono tronqués. Vérifier en thème clair et sombre ; pendant une analyse, le squelette apparaît ; sans analyse, le message vide.</human-check>
  </verify>
  <done>`MatchingCharts.tsx` existe et rend radars (une teinte `primary`, domaine 0–100 fixe), listes de repli (< 3 compétences) et bar chart par statut via `Cell` ; `MatchingReadout.tsx` garde sa signature, charge `MatchingCharts` en `next/dynamic` sous les `CoverageBar` inchangés ; `tsc`, `lint` et `vitest run app/review` verts ; le grep des interdits DESIGN.md renvoie 0.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| LLM → UI | `skillMatches` / `experienceRelevance` sont générés par le modèle et rendus en texte SVG (ticks, tooltips) côté client |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-quick-01 | Tampering | MatchingCharts.tsx (libellés LLM dans `<text>` SVG et tooltips) | accept | React et recharts échappent les chaînes ; aucun `dangerouslySetInnerHTML` ajouté ; `truncateLabel` borne la longueur affichée |
| T-quick-02 | Denial of service | ExperienceRelevanceChart (hauteur = N × 28 px) | accept | N est borné par le schéma Zod en amont (tableau d'expériences d'un CV) ; pas de données utilisateur non validées |
| T-quick-SC | Tampering | installs npm | accept | aucune dépendance ajoutée (`recharts` 2.15.4 déjà installé) |
</threat_model>

<verification>
- `npx vitest run app/review` : tests existants + nouveaux helpers verts.
- `npx tsc --noEmit` et `npm run lint` verts.
- Grep des interdits DESIGN.md sur les deux fichiers de composant → 0 (`glass-panel`, `neon`, `violet`, `amber-`, hex, `rounded-2xl`, `text-[10px]`, `grid-cols`, `Card`).
- `git log --oneline -2` montre deux commits `feat(positionnement): …` sur `graphiques-positionnement`, chacun terminé par la ligne `Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>`.
</verification>

<success_criteria>
- Le panneau « Lecture du matching » montre, dans l'ordre : barres de couverture (inchangées) → un radar `primary` par catégorie ≥ 3 compétences (liste à pastilles sinon) → bar chart horizontal des expériences coloré success / warning / destructive, libellés mono 11 px tronqués à 25 caractères.
- `MatchingReadout` conserve `({ analysis, isAnalyzing })` ; `page.tsx` n'est pas modifié ; recharts n'est chargé que via `next/dynamic` dans ce panneau.
- Squelette pendant l'analyse et message vide inchangés.
- Helpers purs `relevanceToScore`, `truncateLabel`, `groupSkillsByCategory`, `buildExperienceBars` exportés et couverts par vitest ; lint et tsc verts.
</success_criteria>

<output>
Créer `.planning/quick/261125-eye-graphiques-analyse-positionnement/261125-eye-SUMMARY.md` une fois terminé.
</output>
