'use client';

import { Fragment, useState } from 'react';
import { ChevronRight, FileDown, FileText, ListChecks, Undo2 } from 'lucide-react';
import { Panel, PanelFooter, PanelHeader } from '@/components/app/panel';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { CriterionState } from '@/lib/services/positioning-rubric-score';
import { scoreToneText } from '@/lib/utils/score-tone';
import { cn } from '@/lib/utils';
import {
  REGISTER_STATES,
  formatRegisterPoints,
  registerStateLabel,
  type RegisterRow,
  type RegisterSegment,
} from './matching-register';

/** Une couleur par position (DESIGN.md § Couleurs : les trois statuts quand ils signifient quelque chose). */
const STATE_TEXT: Record<CriterionState, string> = {
  proven: 'text-success',
  partial: 'text-warning',
  absent: 'text-destructive',
};
const STATE_FILL: Record<CriterionState, string> = {
  proven: 'bg-success-vivid',
  partial: 'bg-warning-vivid',
  absent: 'bg-destructive-vivid',
};

/**
 * La somme, dessinée : un segment par critère pondéré, large comme son poids, rempli à
 * hauteur des points obtenus. Le remplissage suit une correction du recruteur (200 ms,
 * `transform` seul) ; rien ne bouge en mouvement réduit.
 */
export function RegisterSumBar({ segments }: { segments: ReadonlyArray<RegisterSegment> }): React.JSX.Element {
  return (
    <div className="flex h-3 w-full gap-0.5" role="img" aria-label="Répartition des points par critère">
      {segments.map((segment) => (
        <Tooltip key={segment.keyPointId}>
          <TooltipTrigger
            render={
              <span
                className="block h-full overflow-hidden rounded-[3px] bg-muted"
                style={{ width: `${segment.widthPercent}%` }}
              />
            }
          >
            <span
              className={cn(
                'block h-full w-full origin-left transition-transform duration-200 ease-out motion-reduce:transition-none',
                STATE_FILL[segment.state],
              )}
              style={{ transform: `scaleX(${segment.factor})` }}
            />
          </TooltipTrigger>
          <TooltipContent>
            {segment.label} : {formatRegisterPoints(segment.points)} / {formatRegisterPoints(segment.maxPoints)}
          </TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}

function VerdictSwitch({
  row,
  onChange,
  disabled,
}: {
  row: RegisterRow;
  onChange: (state: CriterionState) => void;
  disabled?: boolean;
}): React.JSX.Element {
  return (
    <ToggleGroup
      value={[row.state]}
      onValueChange={(next) => {
        const state = REGISTER_STATES.find((s) => s === next[0]);
        if (state) onChange(state);
      }}
      spacing={0}
      disabled={disabled}
      aria-label={`Verdict pour « ${row.label} »`}
      className="rounded-full bg-muted p-0.5"
    >
      {REGISTER_STATES.map((state) => (
        <ToggleGroupItem
          key={state}
          value={state}
          className={cn(
            'h-6 min-w-0 rounded-full! px-2 text-xs font-medium text-muted-foreground transition-colors duration-150 ease-out hover:bg-transparent motion-reduce:transition-none',
            'aria-pressed:bg-popover aria-pressed:shadow-(--pill-quiet-shadow)',
            row.state === state && STATE_TEXT[state],
          )}
        >
          {registerStateLabel(state, row.isGate, row.isLevel)}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

interface MatchingRegisterProps {
  rows: ReadonlyArray<RegisterRow>;
  score: number;
  /** Total des points du barème quand le niveau attendu plafonne le score. */
  scoreBeforeCap?: number;
  correctedCount: number;
  cvFileName?: string | null;
  /** Corrige le verdict d'un critère ; absent, le tableau se lit sans se modifier. */
  onVerdictChange?: (keyPointId: string, state: CriterionState) => void;
  onResetCorrections?: () => void;
  /** Enregistrement en cours ou analyse en cours : les sélecteurs sont figés. */
  disabled?: boolean;
  /** Adresse du PDF « fiche de synthèse client » de ce positionnement (phase 17). */
  matchSheetHref?: string | null;
}

/**
 * Le Registre (phase 16) : le score lu comme une addition. Une ligne par critère de la
 * mission : ce qu'elle demande, ce que le CV prouve, le verdict et les points. Le recruteur
 * corrige un verdict quand il en sait plus que le CV ; le total suit. Une ligne se déplie
 * sur la citation, d'où elle vient et ses lignes voisines dans l'expérience.
 */
export function MatchingRegister({
  rows,
  score,
  scoreBeforeCap,
  correctedCount,
  cvFileName,
  onVerdictChange,
  onResetCorrections,
  disabled,
  matchSheetHref,
}: MatchingRegisterProps): React.JSX.Element {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <Panel aria-labelledby="matching-register-heading">
      <PanelHeader
        id="matching-register-heading"
        icon={ListChecks}
        title="Barème de la mission"
        count={`${rows.length} critère${rows.length > 1 ? 's' : ''}`}
        description="Ce que la mission demande, ce que le CV prouve, ce que cela pèse. Corrigez un verdict si vous en savez plus que le CV."
        actions={
          matchSheetHref ? (
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<a href={matchSheetHref} target="_blank" rel="noreferrer" />}
            >
              <FileDown aria-hidden />
              Fiche client
            </Button>
          ) : undefined
        }
      />
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="pl-4">Critère</TableHead>
            <TableHead>Exigence</TableHead>
            <TableHead>Preuve dans le CV</TableHead>
            <TableHead>Verdict</TableHead>
            <TableHead className="pr-4 text-right">Points</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => {
            const open = openId === row.keyPointId;
            const first = row.evidences[0];
            const detailId = `matching-register-${row.keyPointId}`;
            return (
              <Fragment key={row.keyPointId}>
                <TableRow className={cn('hover:bg-transparent', open && 'border-b-0')}>
                  <TableCell className="max-w-64 min-w-52 py-2.5 pl-4 align-top whitespace-normal">
                    <button
                      type="button"
                      className="flex w-full items-start gap-2 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      aria-expanded={open}
                      aria-controls={detailId}
                      onClick={() => setOpenId(open ? null : row.keyPointId)}
                    >
                      <ChevronRight
                        className={cn(
                          'mt-0.5 size-3.5 shrink-0 text-muted-foreground transition-transform duration-150 ease-out motion-reduce:transition-none',
                          open && 'rotate-90',
                        )}
                        aria-hidden
                      />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-foreground">{row.label}</span>
                        {row.sought ? (
                          <span className="mt-0.5 block text-xs text-muted-foreground">{row.sought}</span>
                        ) : null}
                      </span>
                    </button>
                  </TableCell>
                  <TableCell className="py-2.5 align-top">
                    <span className={cn('text-xs', row.isGate ? 'font-semibold text-foreground' : 'text-muted-foreground')}>
                      {row.tierLabel}
                    </span>
                  </TableCell>
                  <TableCell className="max-w-72 py-2.5 align-top">
                    {first ? (
                      <span className="block truncate text-sm text-foreground">{`« ${first.quote} »`}</span>
                    ) : (
                      <span className="text-sm text-muted-foreground">Aucune trace dans le CV</span>
                    )}
                  </TableCell>
                  <TableCell className="py-2 align-top whitespace-normal">
                    {onVerdictChange ? (
                      <VerdictSwitch
                        row={row}
                        disabled={disabled}
                        onChange={(state) => onVerdictChange(row.keyPointId, state)}
                      />
                    ) : (
                      <span className={cn('text-xs font-medium', STATE_TEXT[row.state])}>
                        {registerStateLabel(row.state, row.isGate, row.isLevel)}
                      </span>
                    )}
                    {row.nuance ? <p className="mt-1 max-w-56 pl-2 text-xs text-muted-foreground">{row.nuance}</p> : null}
                  </TableCell>
                  <TableCell className="py-2.5 pr-4 text-right align-top font-mono text-sm tabular-nums">
                    {row.isGate ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      <>
                        <span className={cn('font-semibold', STATE_TEXT[row.state])}>{formatRegisterPoints(row.points)}</span>
                        <span className="text-muted-foreground"> / {formatRegisterPoints(row.maxPoints)}</span>
                      </>
                    )}
                  </TableCell>
                </TableRow>
                {open ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={5} className="px-4 pt-0 pb-3.5 whitespace-normal">
                      <div
                        id={detailId}
                        className="ml-5.5 grid gap-x-8 gap-y-3 rounded-lg bg-field px-3.5 py-3 shadow-(--pill-quiet-shadow) animate-in fade-in duration-200 ease-out motion-reduce:animate-none md:grid-cols-2"
                      >
                        <div className="flex min-w-0 flex-col gap-3">
                          {row.evidences.length > 0 ? (
                            row.evidences.map((evidence) => (
                              <div key={evidence.quote} className="min-w-0">
                                <p className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
                                  <FileText className="size-3 shrink-0" aria-hidden />
                                  <span className="truncate">
                                    {[cvFileName ?? 'CV d’origine', evidence.origin].filter(Boolean).join(' · ')}
                                  </span>
                                </p>
                                {evidence.context ? (
                                  <div className="mt-1.5">
                                    <p className="text-xs text-muted-foreground">{evidence.context.title}</p>
                                    <ul className="mt-1 flex flex-col gap-0.5">
                                      {evidence.context.lines.map((line, index) => (
                                        <li
                                          key={`${index}-${line.text}`}
                                          className={cn(
                                            'rounded-md px-2 py-1 text-sm leading-relaxed',
                                            line.cited
                                              ? 'bg-success-soft text-foreground ring-1 ring-success-edge'
                                              : 'text-muted-foreground',
                                          )}
                                        >
                                          {line.text}
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                ) : (
                                  <p className="mt-1 text-sm leading-relaxed text-foreground">{`« ${evidence.quote} »`}</p>
                                )}
                                {evidence.kind || evidence.repaired ? (
                                  <p className="mt-1 text-xs text-muted-foreground">
                                    {[evidence.kind, evidence.repaired ? 'citation rétablie d’après le CV' : null]
                                      .filter(Boolean)
                                      .join(' · ')}
                                  </p>
                                ) : null}
                              </div>
                            ))
                          ) : (
                            <p className="text-sm text-muted-foreground">
                              L’analyse n’a retrouvé aucun passage du CV sur ce point.
                            </p>
                          )}
                        </div>
                        <div className="flex min-w-0 flex-col gap-2">
                          {row.comment ? <p className="text-sm leading-relaxed text-foreground">{row.comment}</p> : null}
                          {row.note ? <p className="text-xs leading-relaxed text-muted-foreground">{row.note}</p> : null}
                          {!row.comment && !row.note ? (
                            <p className="text-sm text-muted-foreground">L’analyse n’a pas commenté ce critère.</p>
                          ) : null}
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : null}
              </Fragment>
            );
          })}
        </TableBody>
      </Table>
      <PanelFooter>
        {correctedCount > 0 ? (
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>
              {correctedCount} verdict{correctedCount > 1 ? 's' : ''} corrigé{correctedCount > 1 ? 's' : ''} par vous.
              Une nouvelle analyse repart des verdicts du modèle.
            </span>
            {onResetCorrections ? (
              <Button variant="ghost" size="xs" onClick={onResetCorrections} disabled={disabled}>
                <Undo2 aria-hidden />
                Revenir à l’analyse
              </Button>
            ) : null}
          </span>
        ) : (
          <span>Verdicts de l’analyse, non corrigés.</span>
        )}
        <span className="shrink-0 font-mono text-sm tabular-nums text-foreground">
          {typeof scoreBeforeCap === 'number' ? (
            <>
              Total {scoreBeforeCap} / 100, plafonné à{' '}
              <span className={cn('font-semibold', scoreToneText(score))}>{score}</span> par le niveau
            </>
          ) : (
            <>
              Total <span className={cn('font-semibold', scoreToneText(score))}>{score}</span> / 100
            </>
          )}
        </span>
      </PanelFooter>
    </Panel>
  );
}
