'use client';

import { cn } from '@/lib/utils';
import { confidenceToPercent, gaugeArcPath, SCORE_GAUGE, scoreGaugeFill } from '@/lib/utils/score-gauge';
import { scoreToneText } from '@/lib/utils/score-tone';

interface ScoreGaugeProps {
  score: number | null | undefined;
  confidence: 'low' | 'medium' | 'high' | null | undefined;
  className?: string;
}

/**
 * Score de matching en demi-anneau : piste `border`, progression colorée par les seuils
 * de `scoreTone` (≥ 70 `success`, ≥ 40 `warning`, sinon `destructive`), chiffre mono posé
 * au centre-bas. Un arc fin extérieur dit la fiabilité par sa longueur (1/3 faible, 2/3
 * moyenne, plein élevée, absent si non évaluée). Pendant le streaming, la piste seule
 * s'affiche avec « — ». Le SVG est décoratif ; le chiffre reste du vrai texte.
 */
export function ScoreGauge({ score, confidence, className }: ScoreGaugeProps): React.JSX.Element {
  const { viewBox, cx, cy, radius, strokeWidth, confidenceRadius, confidenceStrokeWidth } = SCORE_GAUGE;
  const confidencePercent = confidenceToPercent(confidence);

  return (
    <div className={cn('relative w-44', className)}>
      <svg viewBox={viewBox} className="block h-auto w-full" overflow="visible" aria-hidden>
        <path
          d={gaugeArcPath(100, radius, cx, cy)}
          fill="none"
          stroke="var(--border)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        {score != null ? (
          <path
            d={gaugeArcPath(score, radius, cx, cy)}
            fill="none"
            stroke={scoreGaugeFill(score)}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        ) : null}
        {confidencePercent != null ? (
          <path
            d={gaugeArcPath(confidencePercent, confidenceRadius, cx, cy)}
            fill="none"
            stroke="var(--muted-foreground)"
            strokeWidth={confidenceStrokeWidth}
            strokeOpacity={0.5}
            strokeLinecap="round"
          />
        ) : null}
      </svg>
      <div className="absolute inset-x-0 bottom-0 flex items-baseline justify-center gap-1.5">
        <span
          className={cn(
            'font-mono text-4xl font-semibold leading-none tabular-nums tracking-[-0.01em]',
            score != null ? scoreToneText(score) : 'text-muted-foreground',
          )}
        >
          {score != null ? score : '—'}
        </span>
        <span className="font-mono text-xs tabular-nums text-muted-foreground">/ 100</span>
      </div>
    </div>
  );
}
