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
import { StatusBadge } from '@/components/app/status-badge';
import { formatStrongSkillsCount, skillRelevanceBadge } from './relevance-badge';
import type { ExperienceBar, SkillCategoryGroup, SkillRelevance } from './matching-readout';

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

/** Radar d'une catégorie : domaine 0–100 fixe, sinon une catégorie entièrement « partiel » s'étirerait à 100 %. */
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
          dot={false}
        />
      </RadarChart>
    </ChartContainer>
  );
}

/** Repli sous `RADAR_MIN_SKILLS` compétences : une liste à pastilles. */
function SkillCategoryList({ group }: { group: SkillCategoryGroup }): React.JSX.Element {
  return (
    <ul className="flex flex-col gap-1.5">
      {group.points.map((point, index) => {
        const badge = skillRelevanceBadge(point.relevance);
        return (
          <li key={`${point.skill}-${index}`} className="flex items-center justify-between gap-3">
            <span className="min-w-0 truncate text-sm text-foreground">{point.skill}</span>
            {badge ? <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge> : null}
          </li>
        );
      })}
    </ul>
  );
}

function describeBars(bars: ReadonlyArray<ExperienceBar>): string {
  const counts: Record<SkillRelevance, number> = { strong: 0, partial: 0, missing: 0 };
  for (const bar of bars) counts[bar.level] += 1;
  return `Pertinence des expériences : ${counts.strong} forte${counts.strong > 1 ? 's' : ''}, ${
    counts.partial
  } moyenne${counts.partial > 1 ? 's' : ''}, ${counts.missing} faible${counts.missing > 1 ? 's' : ''}`;
}

/** Une barre horizontale par expérience, colorée par statut (`success` / `warning` / `destructive`). */
function ExperienceRelevanceChart({ bars }: { bars: ExperienceBar[] }): React.JSX.Element {
  return (
    <ChartContainer
      config={EXPERIENCE_CONFIG}
      className="aspect-auto w-full"
      style={{ height: Math.max(96, bars.length * 28 + 16) }}
      role="img"
      aria-label={describeBars(bars)}
    >
      <BarChart data={bars} layout="vertical" margin={{ left: 0, right: 12, top: 4, bottom: 4 }}>
        <XAxis type="number" domain={[0, 100]} hide />
        <YAxis
          type="category"
          dataKey="name"
          width={150}
          interval={0}
          tick={{ fontSize: 11, fill: 'var(--muted-foreground)', fontFamily: 'var(--font-mono)' }}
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
 * Graphiques de la lecture du matching, sous les barres de couverture : un radar
 * `primary` par catégorie d'au moins trois compétences (liste à pastilles sinon),
 * puis la pertinence des expériences en barres horizontales colorées par statut.
 * Chargé en `next/dynamic` depuis `MatchingReadout` (recharts est lourd).
 */
export function MatchingCharts({
  groups,
  bars,
}: {
  groups: SkillCategoryGroup[];
  bars: ExperienceBar[];
}): React.JSX.Element | null {
  if (groups.length === 0 && bars.length === 0) return null;

  return (
    <div className="flex flex-col gap-5">
      {groups.length > 0 ? (
        <div className="flex flex-col gap-3">
          <SubHeading count={groups.length}>Compétences par catégorie</SubHeading>
          <ul className="flex flex-col gap-4">
            {groups.map((group) => (
              <li key={group.category} className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-3">
                  <h4 className="min-w-0 truncate text-sm font-medium text-foreground">{group.category}</h4>
                  <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                    {formatStrongSkillsCount({ strong: group.strong, total: group.total })}
                  </span>
                </div>
                {group.hasRadar ? <SkillCategoryRadar group={group} /> : <SkillCategoryList group={group} />}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {bars.length > 0 ? (
        <div className="flex flex-col gap-3">
          <SubHeading count={bars.length}>Pertinence des expériences</SubHeading>
          <ExperienceRelevanceChart bars={bars} />
          <dl className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {EXPERIENCE_LEGEND.map((item) => (
              <div key={item.level} className="flex items-center gap-1.5">
                <dt className="sr-only">{item.label}</dt>
                <span className={cn('inline-block h-2 w-4 rounded-full', item.className)} aria-hidden />
                <dd>{item.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
    </div>
  );
}
