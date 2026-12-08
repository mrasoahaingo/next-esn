'use client';

import type { ReactNode } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  XAxis,
  YAxis,
} from 'recharts';
import { cn } from '@/lib/utils';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatStrongSkillsCount } from './relevance-badge';
import {
  ALL_SKILLS_CATEGORY,
  RELEVANCE_FILL,
  type ExperienceBar,
  type ExperienceTimeline as ExperienceTimelineData,
  type RadarPoint,
  type SkillCategoryGroup,
  type SkillRelevance,
} from './matching-readout';

/** Une seule teinte par graphique (DESIGN.md § Couleurs → « Graphiques ») : `primary`. */
const RADAR_CONFIG: ChartConfig = {
  score: { label: 'Pertinence', color: 'var(--primary)' },
};

const EXPERIENCE_CONFIG: ChartConfig = {
  score: { label: 'Pertinence', color: 'var(--primary)' },
};

const EXPERIENCE_LEGEND: ReadonlyArray<{ level: SkillRelevance; label: string; className: string }> = [
  { level: 'strong', label: 'Forte', className: 'bg-success' },
  { level: 'partial', label: 'Moyenne', className: 'bg-warning' },
  { level: 'missing', label: 'Faible', className: 'bg-destructive' },
];

type TooltipPayload = ReadonlyArray<{ payload?: { skill?: string; experience?: string } }> | undefined;

/** L'info-bulle affiche le nom complet, pas le libellé d'axe tronqué. */
function fullSkillName(_label: unknown, payload: TooltipPayload): string {
  return payload?.[0]?.payload?.skill ?? '';
}

function fullExperienceName(_label: unknown, payload: TooltipPayload): string {
  return payload?.[0]?.payload?.experience ?? '';
}

function SubHeading({ children, count }: { children: ReactNode; count: number }): React.JSX.Element {
  return (
    <div className="flex items-center gap-2">
      <h3 className="text-xs font-semibold text-foreground">{children}</h3>
      <span className="font-mono text-xs tabular-nums text-muted-foreground">{count}</span>
    </div>
  );
}

function describeGroup(group: SkillCategoryGroup): string {
  return `${group.category} : ${formatStrongSkillsCount({ strong: group.strong, total: group.total }) ?? 'aucune compétence évaluée'}`;
}

/**
 * Sommet du radar coloré par statut. recharts passe le point calculé en `payload`,
 * dont le `payload` est la donnée d'origine (`RadarPoint`).
 */
type RadarDotProps = {
  cx?: number;
  cy?: number;
  index?: number;
  payload?: { payload?: RadarPoint };
};

function renderRadarDot(props: RadarDotProps): React.JSX.Element {
  return (
    <circle
      key={`dot-${props.index ?? 0}`}
      cx={props.cx}
      cy={props.cy}
      r={3}
      fill={RELEVANCE_FILL[props.payload?.payload?.relevance ?? 'missing']}
      stroke="var(--background)"
      strokeWidth={1}
    />
  );
}

/**
 * Radar d'une catégorie : polygone et remplissage `primary`, un point par sommet coloré par
 * statut. Domaine 0–100 fixe, sinon une catégorie entièrement « partiel » s'étirerait à 100 %.
 */
function SkillCategoryRadar({ group }: { group: SkillCategoryGroup }): React.JSX.Element {
  return (
    <ChartContainer
      config={RADAR_CONFIG}
      className="aspect-auto h-[190px] w-full"
      role="img"
      aria-label={describeGroup(group)}
    >
      <RadarChart data={group.points} margin={{ top: 8, right: 16, bottom: 8, left: 16 }}>
        <PolarGrid stroke="var(--border)" />
        <PolarAngleAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
        <ChartTooltip content={<ChartTooltipContent hideIndicator labelFormatter={fullSkillName} />} />
        <Radar
          dataKey="score"
          stroke="var(--primary)"
          fill="var(--primary)"
          fillOpacity={0.2}
          strokeWidth={2}
          isAnimationActive={false}
          dot={renderRadarDot}
        />
      </RadarChart>
    </ChartContainer>
  );
}

function describeBars(bars: ReadonlyArray<ExperienceBar>): string {
  const counts: Record<SkillRelevance, number> = { strong: 0, partial: 0, missing: 0 };
  for (const bar of bars) counts[bar.level] += 1;
  return `Pertinence des expériences : ${counts.strong} forte${counts.strong > 1 ? 's' : ''}, ${
    counts.partial
  } moyenne${counts.partial > 1 ? 's' : ''}, ${counts.missing} faible${counts.missing > 1 ? 's' : ''}`;
}

const EXPERIENCE_ROW_HEIGHT = 36;

type ExperienceTickProps = { x?: number; y?: number; index?: number };

/** Libellé d'axe sur deux lignes : le rôle, puis « entreprise · années » en retrait. */
function ExperienceTick({ x = 0, y = 0, index = 0, bars }: ExperienceTickProps & { bars: ExperienceBar[] }) {
  const label = bars[index]?.label;
  if (!label) return null;
  return (
    <text x={x} y={y} textAnchor="end" fontSize={11} fontFamily="var(--font-mono)">
      <tspan x={x} dy={label.detail ? '-0.15em' : '0.35em'} fill="var(--foreground)">
        {label.role}
      </tspan>
      {label.detail ? (
        <tspan x={x} dy="1.25em" fontSize={10} fill="var(--muted-foreground)">
          {label.detail}
        </tspan>
      ) : null}
    </text>
  );
}

/**
 * Repli quand une période ne se lit pas : une barre horizontale par expérience,
 * colorée par statut (`success` / `warning` / `destructive`).
 */
function ExperienceRelevanceChart({ bars }: { bars: ExperienceBar[] }): React.JSX.Element {
  return (
    <ChartContainer
      config={EXPERIENCE_CONFIG}
      className="aspect-auto w-full"
      style={{ height: Math.max(96, bars.length * EXPERIENCE_ROW_HEIGHT + 16) }}
      role="img"
      aria-label={describeBars(bars)}
    >
      <BarChart data={bars} layout="vertical" margin={{ left: 0, right: 12, top: 4, bottom: 4 }}>
        <XAxis type="number" domain={[0, 100]} hide />
        <YAxis
          type="category"
          dataKey="name"
          width={184}
          interval={0}
          tick={(props: ExperienceTickProps) => <ExperienceTick {...props} bars={bars} />}
          axisLine={false}
          tickLine={false}
        />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent hideIndicator labelFormatter={fullExperienceName} />}
        />
        <Bar dataKey="score" radius={[0, 4, 4, 0]} barSize={14} isAnimationActive={false}>
          {bars.map((bar, index) => (
            <Cell key={`${bar.experience}-${index}`} fill={bar.fill} />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

/**
 * Frise temporelle des expériences, en HTML pur : une règle d'années en tête, puis une
 * ligne par expérience — libellé sur deux lignes à gauche, piste `muted` à droite avec
 * un segment coloré par statut, le nom complet en info-bulle.
 */
function ExperienceTimeline({ timeline }: { timeline: ExperienceTimelineData }): React.JSX.Element {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3" aria-hidden>
        <div className="w-44 shrink-0" />
        <div className="relative h-4 flex-1 border-b border-border">
          {timeline.yearTicks.map((tick) => (
            <span
              key={tick.year}
              className="absolute top-0 -translate-x-1/2 font-mono text-xs tabular-nums text-muted-foreground"
              style={{ left: `${tick.percent}%` }}
            >
              {tick.year}
            </span>
          ))}
        </div>
      </div>
      <ul className="flex flex-col gap-2">
        {timeline.rows.map((row, index) => (
          <li key={`${row.experience}-${index}`} role="img" aria-label={row.description} className="flex items-center gap-3">
            <div className="w-44 min-w-0 shrink-0">
              <span className="block truncate font-mono text-xs text-foreground">{row.label.role}</span>
              {row.label.detail ? (
                <span className="block truncate font-mono text-xs text-muted-foreground">{row.label.detail}</span>
              ) : null}
            </div>
            <div className="relative h-3 flex-1 rounded-sm bg-muted">
              <Tooltip>
                <TooltipTrigger
                  render={
                    <span
                      className="absolute inset-y-0 rounded-sm"
                      style={{ left: `${row.leftPercent}%`, width: `${row.widthPercent}%`, backgroundColor: row.fill }}
                    />
                  }
                />
                <TooltipContent>{row.experience}</TooltipContent>
              </Tooltip>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Graphiques de la lecture du matching, sous les pastilles par catégorie : un radar
 * `primary` par catégorie d'au moins trois compétences (sommets colorés par statut),
 * puis les expériences sur une frise temporelle quand toutes leurs périodes se lisent,
 * sinon en barres horizontales colorées par statut.
 * Chargé en `next/dynamic` depuis `MatchingReadout` (recharts est lourd).
 */
export function MatchingCharts({
  groups,
  bars,
  timeline,
}: {
  groups: SkillCategoryGroup[];
  bars: ExperienceBar[];
  timeline: ExperienceTimelineData | null;
}): React.JSX.Element | null {
  if (groups.length === 0 && bars.length === 0) return null;

  const isGlobalRadar = groups.length === 1 && groups[0].category === ALL_SKILLS_CATEGORY;

  return (
    <div className="flex flex-col gap-5">
      {groups.length > 0 ? (
        <div className="flex flex-col gap-3">
          <SubHeading count={isGlobalRadar ? groups[0].total : groups.length}>
            {isGlobalRadar ? 'Radar des compétences' : 'Radar par catégorie'}
          </SubHeading>
          <ul className="flex flex-col gap-4">
            {groups.map((group) => (
              <li key={group.category} className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-3">
                  <h4 className="min-w-0 truncate text-sm font-medium text-foreground">{group.category}</h4>
                  <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                    {formatStrongSkillsCount({ strong: group.strong, total: group.total })}
                  </span>
                </div>
                <SkillCategoryRadar group={group} />
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {bars.length > 0 ? (
        <div className="flex flex-col gap-3">
          <SubHeading count={bars.length}>Pertinence des expériences</SubHeading>
          {timeline ? <ExperienceTimeline timeline={timeline} /> : <ExperienceRelevanceChart bars={bars} />}
          <dl className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {EXPERIENCE_LEGEND.map((item) => (
              <div key={item.level} className="flex items-center gap-1.5">
                <dt className="sr-only">{item.label}</dt>
                <span className={cn('inline-block h-3 w-3 rounded-sm', item.className)} aria-hidden />
                <dd>{item.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
    </div>
  );
}
