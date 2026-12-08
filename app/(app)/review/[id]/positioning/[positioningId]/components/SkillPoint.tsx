'use client';

import { useId, useState } from 'react';
import { FileText } from 'lucide-react';
import type { PositioningAnalysis } from '@/lib/schema';
import { StatusBadge } from '@/components/app/status-badge';
import { cn } from '@/lib/utils';
import { skillRelevanceBadge } from './relevance-badge';
import { evidenceKindLabel, evidenceLineLabel, evidenceOf } from './skill-point';

type SkillMatch = NonNullable<PositioningAnalysis['skillMatches']>[number];

const LINE_BUTTON =
  'flex w-full min-w-0 items-baseline gap-2 rounded-sm text-left text-xs text-muted-foreground transition-colors duration-[120ms] ease-out hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none';

/**
 * Un point de l'analyse, relu comme dans la fenêtre du héros de la landing
 * (r32, « des scènes à l'établi ») : la pastille de niveau (Fort, Partiel,
 * Manquant), la compétence, ce que l'IA en dit, puis **la citation du CV sur une
 * ligne**. Un clic l'ouvre en entier sous le point, avec le fichier d'origine et
 * la note détaillée ; sans preuve, le point le dit (« Aucune citation dans le
 * CV ») et la note reste accessible. Le contenu ouvert apparaît en fondu
 * (220 ms, rien en mouvement réduit) ; la hauteur n'est pas animée.
 */
export function SkillPoint({
  skill,
  cvFileName,
  open: openProp,
  onOpenChange,
  lineData,
}: {
  skill: Partial<SkillMatch>;
  cvFileName?: string | null;
  /** Ouverture contrôlée de la citation (aperçu de la landing piloté par script) ; sans elle, état interne. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Attributs `data-*` posés sur la ligne « Citation du CV » (cible du curseur de la landing). */
  lineData?: Record<`data-${string}`, string>;
}): React.JSX.Element {
  const [openState, setOpenState] = useState(false);
  const open = openProp ?? openState;
  const setOpen = (next: boolean): void => {
    if (openProp === undefined) setOpenState(next);
    onOpenChange?.(next);
  };
  const id = useId();
  const badge = skillRelevanceBadge(skill.relevance);
  const comment = skill.comment?.trim() ?? '';
  const note = skill.note?.trim() ?? '';
  const evidence = evidenceOf(skill.evidenceQuote);
  const category = skill.category?.trim() ?? '';
  // Phase 15 : ce que le code a retrouvé dans le CV, et ce que la preuve vaut.
  const lineLabel = evidenceLineLabel(skill.evidenceStatus, !!evidence);
  const kindLabel = evidence ? evidenceKindLabel(skill.evidenceKind, skill.evidenceMonths) : null;
  const origin = skill.evidenceOrigin?.trim() || null;
  const detailId = `${id}-detail`;
  const hasDetail = !!evidence || !!note;

  return (
    <li className="px-4 py-3">
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        {badge ? <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge> : null}
        <span className="min-w-0 text-sm font-medium text-foreground">{skill.skill}</span>
        {category ? <span className="text-xs text-muted-foreground">· {category}</span> : null}
        {kindLabel ? <span className="text-xs text-muted-foreground">· {kindLabel}</span> : null}
      </div>
      {comment ? <p className="mt-1 text-sm text-muted-foreground">{comment}</p> : null}

      {hasDetail ? (
        <button
          type="button"
          className={cn(LINE_BUTTON, 'mt-1.5')}
          aria-expanded={open}
          aria-controls={detailId}
          onClick={() => setOpen(!open)}
          {...lineData}
        >
          <span className="shrink-0 font-semibold text-primary">{lineLabel}</span>
          {evidence ? (
            <span className={cn('min-w-0', open ? 'sr-only' : 'truncate')}>{`« ${evidence} »`}</span>
          ) : (
            <span className="min-w-0 truncate">{open ? 'Masquer la note' : 'Voir la note de l’analyse'}</span>
          )}
        </button>
      ) : (
        <p className="mt-1.5 text-xs text-muted-foreground">{lineLabel}</p>
      )}

      {open && hasDetail ? (
        <div
          id={detailId}
          className="mt-2 rounded-lg border border-transparent bg-field px-3 py-2.5 shadow-(--pill-quiet-shadow) animate-in fade-in slide-in-from-top-1 duration-200 ease-out motion-reduce:animate-none"
        >
          {evidence ? (
            <>
              <p className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
                <FileText className="size-3 shrink-0" aria-hidden />
                <span className="truncate">{[cvFileName ?? 'CV d’origine', origin].filter(Boolean).join(' · ')}</span>
              </p>
              <p className="mt-1 text-sm leading-relaxed text-foreground">{`« ${evidence} »`}</p>
            </>
          ) : null}
          {note ? <p className={cn('text-xs leading-relaxed text-muted-foreground', evidence && 'mt-2')}>{note}</p> : null}
        </div>
      ) : null}
    </li>
  );
}
