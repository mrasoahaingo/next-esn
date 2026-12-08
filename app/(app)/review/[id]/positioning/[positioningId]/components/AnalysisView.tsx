'use client';

import { AlertTriangle, Briefcase, ChevronDown, Gauge, Wrench } from 'lucide-react';
import type { ExtractedCV, JobPostingAnalysis, PositioningAnalysis } from '@/lib/schema';
import {
  criterionState,
  skillMatchesForKeyPoint,
  type CriterionState,
} from '@/lib/services/positioning-rubric-score';
import { useRollingNumber } from '@/lib/hooks/useRollingNumber';
import type { PositioningAnalysisStreamMeta } from '@/lib/types/positioning-analysis-stream';
import { SectionShell } from '@/app/(app)/review/components/SectionShell';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Panel, PanelBody, PanelHeader } from '@/components/app/panel';
import { StatusBadge } from '@/components/app/status-badge';
import type { PositioningRecruiterAnswerEntry } from '@/lib/services/positioning.service';
import { AiGenerationInfoIcon } from '@/components/ai/ai-generation-info';
import { cn } from '@/lib/utils';
import { countStrongSkills } from './matching-readout';
import { MatchingRegister, RegisterSumBar } from './MatchingRegister';
import {
  buildRegisterRows,
  buildRegisterSegments,
  countRegisterCorrections,
  registerStateLabel,
} from './matching-register';
import { ScoreGauge } from './ScoreGauge';
import { SkillPoint } from './SkillPoint';
import {
  confidenceBadge,
  decisionBadge,
  experienceRelevanceBadge,
  formatCount,
  formatStrongSkillsCount,
  scoreMethodLine,
} from './relevance-badge';

interface AnalysisViewProps {
  analysis: Partial<PositioningAnalysis> | null;
  isAnalyzing: boolean;
  streamMeta?: PositioningAnalysisStreamMeta | null;
  onReAnalyze?: () => void;
  reAnalyzeDisabled?: boolean;
  /**
   * Contexte recruteur **tel qu’injecté pour le dernier calcul** (colonne `analysis_recruiter_answers`),
   * pas la saisie live de l’affinage.
   */
  analysisSnapshotRecruiterEntries: Record<string, PositioningRecruiterAnswerEntry[]>;
  /** Masquer le bloc (ex. streaming : le snapshot du nouveau calcul n’est pas encore écrit). */
  hideRecruiterSnapshot?: boolean;
  onRemoveRecruiterAnswerEntry?: (key: string, entryId: string) => void;
  /** Affinage modifié par rapport au snapshot : relancer pour intégrer au score. */
  recruiterDraftsDifferFromSnapshot?: boolean;
  /** Identifiants gateway des modèles utilisés pour ce calcul (colonne `ai_analysis_models`). */
  modelsSummaryLabel?: string | null;
  /** Détail par tâche LLM pour l'affichage dans le tooltip. */
  modelsByTask?: Record<string, string> | null;
  /** Lien vers le positionnement (historique dans l’onglet dédié). */
  aiInfoHistoryHref?: string | null;
  aiInfoHistoryLinkLabel?: string | null;
  /** Nom du fichier du CV d'origine, affiché avec chaque citation (r32). */
  cvFileName?: string | null;
  /**
   * Quels panneaux rendre (phase 16) : `verdict` = Score et critères, `details` = le reste.
   * La page s'en sert pour poser le Registre en pleine largeur au-dessus de la grille.
   */
  sections?: 'all' | 'verdict' | 'details';
  /** Points clés de la mission : ce que chaque critère demande (Registre). */
  keyPoints?: JobPostingAnalysis['keyPoints'] | null;
  /** CV d'origine : situe une citation parmi les lignes voisines de son expérience (Registre). */
  sourceCv?: ExtractedCV | null;
  /** Correction d'un verdict par le recruteur ; absent, le Registre se lit sans se modifier. */
  onRecruiterVerdict?: (keyPointId: string, state: CriterionState) => void;
  onResetRecruiterVerdicts?: () => void;
  /** Enregistrement en cours : les sélecteurs du Registre sont figés. */
  registerDisabled?: boolean;
  /** Adresse du PDF « fiche de synthèse client » (Registre). */
  matchSheetHref?: string | null;
  /** Rappel posé entre le score et le Registre (solidité du barème de la mission, phase 18). */
  rubricNotice?: React.ReactNode;
}

const GATE_STATE_TONE: Record<CriterionState, 'ok' | 'warn' | 'err'> = { proven: 'ok', partial: 'warn', absent: 'err' };

/**
 * Corps du panneau « Score » quand le score est calculé sur le barème (phase 16) : le
 * chiffre, la décision et la fiabilité ; le résumé et la somme dessinée ; les critères
 * éliminatoires. Le chiffre roule quand une correction du recruteur change le total.
 */
function RegisterScoreBody({
  analysis,
  recruiterDraftsDifferFromSnapshot,
}: {
  analysis: Partial<PositioningAnalysis>;
  recruiterDraftsDifferFromSnapshot?: boolean;
}): React.JSX.Element {
  const rubric = analysis.rubric;
  const score = analysis.matchScore ?? rubric?.score ?? 0;
  const shown = useRollingNumber(score, 350) ?? score;
  const confidence = confidenceBadge(analysis.matchScoreConfidence);
  const confidenceNote = analysis.matchScoreConfidenceNote?.trim();
  const decision = decisionBadge(rubric?.decision);
  const method = scoreMethodLine(rubric);
  const gates = (rubric?.criteria ?? []).filter((c) => c.tier === 'hard_constraint');

  return (
    <div className="grid gap-x-8 gap-y-5 md:grid-cols-[auto_minmax(0,1fr)] xl:grid-cols-[auto_minmax(0,1fr)_minmax(0,20rem)]">
      <div className="flex flex-col items-start gap-2.5">
        <ScoreGauge score={shown} confidence={analysis.matchScoreConfidence} />
        <div className="flex flex-wrap items-center gap-1.5">
          {decision ? <StatusBadge tone={decision.tone}>{decision.label}</StatusBadge> : null}
          <Tooltip>
            <TooltipTrigger render={<StatusBadge tone={confidence.tone} className="cursor-help" tabIndex={0} />}>
              {confidence.label}
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-sm">
              {confidenceNote ? confidenceNote : 'Contexte non détaillé pour cette analyse.'}
            </TooltipContent>
          </Tooltip>
        </div>
      </div>

      <div className="min-w-0 space-y-3">
        {analysis.matchSummary ? (
          <p className="text-sm leading-relaxed text-foreground">{analysis.matchSummary}</p>
        ) : (
          <p className="text-sm text-muted-foreground">Aucune synthèse pour ce calcul.</p>
        )}
        <div>
          <RegisterSumBar segments={buildRegisterSegments(rubric)} />
          {method ? <p className="mt-2 text-xs text-muted-foreground">{method.text}</p> : null}
        </div>
        {recruiterDraftsDifferFromSnapshot && (
          <Alert className="border-warning/40 bg-warning/8 text-foreground">
            <AlertTitle>Contexte modifié depuis ce calcul</AlertTitle>
            <AlertDescription>
              Le panneau Questions contient des réponses ou notes qui ne sont pas encore dans ce score.
              Relancez l’analyse pour les prendre en compte.
            </AlertDescription>
          </Alert>
        )}
      </div>

      {gates.length > 0 ? (
        <div className="min-w-0 md:col-span-2 xl:col-span-1">
          <h3 className="text-xs font-semibold text-muted-foreground">
            {gates.some((gate) => gate.level) ? 'Niveau et critères éliminatoires' : 'Critères éliminatoires'}
          </h3>
          <ul className="mt-2 flex flex-col gap-2">
            {gates.map((gate) => {
              const state = criterionState(gate);
              return (
                <li key={gate.keyPointId} className="flex items-center justify-between gap-3">
                  <span className="min-w-0 text-sm text-foreground">{gate.label}</span>
                  <StatusBadge tone={GATE_STATE_TONE[state]}>{registerStateLabel(state, true, !!gate.level)}</StatusBadge>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

type SectionStatus = 'pending' | 'streaming' | 'done';

function hasData(analysis: Partial<PositioningAnalysis> | null, key: string): boolean {
  if (!analysis) return false;
  const val = (analysis as Record<string, unknown>)[key];
  if (Array.isArray(val)) return val.length > 0;
  if (typeof val === 'number') return true;
  return !!val;
}

function branchActiveForSection(
  sectionKey: string,
  meta: PositioningAnalysisStreamMeta | null | undefined,
): boolean {
  const b = meta?.activeBranches;
  if (!b?.length) return false;
  if (sectionKey === 'skillMatches') return b.includes('skills');
  if (sectionKey === 'experienceRelevance') return b.includes('experiences');
  if (sectionKey === 'gaps') return b.includes('gaps');
  if (sectionKey === 'matchScore') return b.includes('synthesis');
  return false;
}

/** Ordre logique d’affichage : compétences → expériences → lacunes → score (synthèse en dernier). */
function getSectionStatus(
  analysis: Partial<PositioningAnalysis> | null,
  isAnalyzing: boolean,
  key: string,
  prevKeys: string[],
  streamMeta?: PositioningAnalysisStreamMeta | null,
): SectionStatus {
  if (!isAnalyzing) {
    if (hasData(analysis, key)) return 'done';
    // Après sauvegarde / rechargement : [] est un résultat valide (aucune ligne extraite), pas « en attente »
    const raw = analysis && (analysis as Record<string, unknown>)[key];
    if (Array.isArray(raw)) return 'done';
    return 'pending';
  }
  if (hasData(analysis, key)) return 'done';

  if (streamMeta?.activeBranches?.length && branchActiveForSection(key, streamMeta)) {
    return 'streaming';
  }

  const parallelPhase =
    streamMeta?.phase === 'extracting' && (streamMeta.activeBranches?.length ?? 0) > 0;
  if (parallelPhase) {
    return 'pending';
  }

  const allPrevDone = prevKeys.every((k) => hasData(analysis, k));
  return allPrevDone ? 'streaming' : 'pending';
}

function parseAnswerKey(key: string): { audience: 'candidat' | 'client' | 'autre'; question: string } {
  if (key.startsWith('candidat:')) return { audience: 'candidat', question: key.slice('candidat:'.length) };
  if (key.startsWith('client:')) return { audience: 'client', question: key.slice('client:'.length) };
  return { audience: 'autre', question: key };
}

function formatEntryDateShort(iso: string): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' }).format(
      new Date(iso),
    );
  } catch {
    return iso;
  }
}

/** Pied du panneau Score : le contexte recruteur du dernier calcul, replié par défaut. */
function RecruiterContextFooter({
  recruiterAnswerEntries,
  onRemoveRecruiterAnswerEntry,
}: {
  recruiterAnswerEntries: Record<string, PositioningRecruiterAnswerEntry[]>;
  onRemoveRecruiterAnswerEntry?: (key: string, entryId: string) => void;
}) {
  const keys = Object.keys(recruiterAnswerEntries).filter((k) => (recruiterAnswerEntries[k]?.length ?? 0) > 0);
  if (keys.length === 0) return null;

  const sorted = [...keys].sort((a, b) => a.localeCompare(b, 'fr'));
  const rows = sorted.map((key) => ({
    key,
    question: parseAnswerKey(key).question,
    audience: parseAnswerKey(key).audience,
    items: recruiterAnswerEntries[key] ?? [],
  }));
  const total = rows.reduce((n, r) => n + r.items.length, 0);

  return (
    <details className="group/context border-t border-border">
      <summary
        className={cn(
          'flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-2.5 text-xs text-muted-foreground outline-none',
          'focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden',
        )}
      >
        <span className="font-medium text-foreground">Contexte pris en compte</span>
        <span className="flex items-center gap-2 font-mono tabular-nums">
          {formatCount(total, 'note', 'notes')}
          <ChevronDown
            className="size-4 transition-transform duration-[220ms] ease-out group-open/context:rotate-180 motion-reduce:transition-none"
            aria-hidden
          />
        </span>
      </summary>
      <div className="border-t border-border px-4 py-4">
        <p className="text-xs text-muted-foreground">
          Notes et réponses qui ont servi au dernier calcul du score. Les ajouts du panneau Questions
          n’apparaissent ici qu’après une relance de l’analyse.
        </p>
        <div className="mt-4 grid gap-6 lg:grid-cols-2">
          {(['candidat', 'client'] as const).map((aud) => {
            const subset = rows.filter((r) => r.audience === aud);
            if (!subset.length) return null;
            return (
              <div key={aud} className="min-w-0">
                <h4 className="mb-2 text-sm font-medium text-foreground">
                  {aud === 'candidat' ? 'Candidat' : 'Client'}
                </h4>
                <ul className="divide-y divide-border">
                  {subset.map(({ key, question, items }) => (
                    <li key={key} className="py-3 text-sm">
                      <p className="font-medium text-foreground">{question}</p>
                      <ul className="mt-2 space-y-2">
                        {items.map((e) => (
                          <li key={e.id} className="flex gap-3">
                            <div className="min-w-0 flex-1">
                              <p className="font-mono text-xs tabular-nums text-muted-foreground">
                                {formatEntryDateShort(e.createdAt)}
                              </p>
                              <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                                {e.text}
                              </p>
                            </div>
                            {onRemoveRecruiterAnswerEntry && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="shrink-0 text-muted-foreground hover:text-destructive"
                                onClick={() => onRemoveRecruiterAnswerEntry(key, e.id)}
                              >
                                Retirer
                              </Button>
                            )}
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </details>
  );
}


/**
 * Résultats de l'analyse en quatre panneaux (DESIGN.md § Révision v2) : Score en deux
 * colonnes (chiffre + fiabilité / texte), Compétences en tableau, Expériences et
 * Lacunes en listes. Pendant l'analyse, `SectionShell` vit dans le corps de chaque
 * panneau : l'en-tête reste, le corps attend ou dit « En cours ».
 */
export function AnalysisView({
  analysis,
  isAnalyzing,
  streamMeta,
  onReAnalyze,
  reAnalyzeDisabled,
  analysisSnapshotRecruiterEntries,
  hideRecruiterSnapshot,
  onRemoveRecruiterAnswerEntry,
  recruiterDraftsDifferFromSnapshot,
  modelsSummaryLabel,
  modelsByTask,
  aiInfoHistoryHref,
  aiInfoHistoryLinkLabel,
  cvFileName,
  sections = 'all',
  keyPoints,
  sourceCv,
  onRecruiterVerdict,
  onResetRecruiterVerdicts,
  registerDisabled,
  matchSheetHref,
  rubricNotice,
}: AnalysisViewProps) {
  if (!analysis && !isAnalyzing) return null;

  // Phase 16 : quand le score est calculé sur le barème, les critères se lisent dans le Registre.
  const rubric = !isAnalyzing && analysis?.rubric?.method === 'rubric' ? analysis.rubric : null;
  const showVerdict = sections !== 'details';
  const showDetails = sections !== 'verdict';

  const score = analysis?.matchScore;
  const confidence = confidenceBadge(analysis?.matchScoreConfidence);
  const confidenceNote = analysis?.matchScoreConfidenceNote?.trim();
  const scoreMethod = scoreMethodLine(analysis?.rubric);

  const skills = analysis?.skillMatches ?? [];
  const criterionSkills = new Set(
    (rubric?.criteria ?? []).flatMap((c) => skillMatchesForKeyPoint({ id: c.keyPointId, label: c.label }, skills)),
  );
  /** En Registre, les compétences relevées hors barème gardent leur panneau. */
  const listedSkills = rubric ? skills.filter((sm) => !criterionSkills.has(sm)) : skills;
  const experiences = analysis?.experienceRelevance ?? [];
  const gaps = analysis?.gaps ?? [];

  const scoreStatus = getSectionStatus(
    analysis,
    isAnalyzing,
    'matchScore',
    ['skillMatches', 'experienceRelevance', 'gaps'],
    streamMeta,
  );
  const skillsStatus = getSectionStatus(analysis, isAnalyzing, 'skillMatches', [], streamMeta);
  const experiencesStatus = getSectionStatus(
    analysis,
    isAnalyzing,
    'experienceRelevance',
    ['skillMatches'],
    streamMeta,
  );
  const gapsStatus = getSectionStatus(
    analysis,
    isAnalyzing,
    'gaps',
    ['skillMatches', 'experienceRelevance'],
    streamMeta,
  );

  return (
    <div className="space-y-4">
      {/* Score — après le détail (synthèse streamée en dernier) */}
      {showVerdict ? (
      <Panel aria-labelledby="analysis-score-heading">
        <PanelHeader
          id="analysis-score-heading"
          icon={Gauge}
          title="Score"
          actions={
            <>
              <AiGenerationInfoIcon
                variant="positioning_analysis"
                modelsLabel={modelsSummaryLabel}
                modelsByTask={modelsByTask}
                historyHref={aiInfoHistoryHref ?? undefined}
                historyLinkLabel={aiInfoHistoryLinkLabel ?? undefined}
                className="h-7 w-7"
              />
              {onReAnalyze && !isAnalyzing && analysis ? (
                <Button variant="outline" size="sm" onClick={onReAnalyze} disabled={reAnalyzeDisabled}>
                  Relancer l’analyse
                </Button>
              ) : null}
            </>
          }
        />
        <PanelBody>
          <SectionShell status={scoreStatus} label="Calcul du score…">
            {rubric && analysis ? (
              <RegisterScoreBody
                analysis={analysis}
                recruiterDraftsDifferFromSnapshot={recruiterDraftsDifferFromSnapshot}
              />
            ) : (
            <div className="grid gap-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-6">
              <div className="flex flex-col items-start gap-2.5">
                <ScoreGauge score={score} confidence={analysis?.matchScoreConfidence} />
                <Tooltip>
                  <TooltipTrigger
                    render={<StatusBadge tone={confidence.tone} className="cursor-help" tabIndex={0} />}
                  >
                    {confidence.label}
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="max-w-sm">
                    {confidenceNote ? confidenceNote : 'Contexte non détaillé pour cette analyse.'}
                  </TooltipContent>
                </Tooltip>
              </div>

              <div className="min-w-0 space-y-3">
                {analysis?.matchSummary ? (
                  <p className="text-sm leading-relaxed text-foreground">{analysis.matchSummary}</p>
                ) : (
                  <p className="text-sm text-muted-foreground">Aucune synthèse pour ce calcul.</p>
                )}

                {scoreMethod ? (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <p className="text-xs text-muted-foreground">{scoreMethod.text}</p>
                    {scoreMethod.gates ? (
                      <StatusBadge tone={scoreMethod.gates.tone}>{scoreMethod.gates.label}</StatusBadge>
                    ) : null}
                  </div>
                ) : null}

                {recruiterDraftsDifferFromSnapshot && (
                  <Alert className="border-warning/40 bg-warning/8 text-foreground">
                    <AlertTitle>Contexte modifié depuis ce calcul</AlertTitle>
                    <AlertDescription>
                      Le panneau Questions contient des réponses ou notes qui ne sont pas encore dans ce score.
                      Relancez l’analyse pour les prendre en compte.
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            </div>
            )}
          </SectionShell>
        </PanelBody>
        {!hideRecruiterSnapshot && (
          <RecruiterContextFooter
            recruiterAnswerEntries={analysisSnapshotRecruiterEntries}
            onRemoveRecruiterAnswerEntry={onRemoveRecruiterAnswerEntry}
          />
        )}
      </Panel>
      ) : null}

      {showVerdict && rubric ? rubricNotice : null}

      {/* Registre : les critères du barème, un par ligne (phase 16) */}
      {showVerdict && rubric ? (
        <MatchingRegister
          rows={buildRegisterRows({ rubric, skillMatches: skills, keyPoints, cv: sourceCv })}
          score={analysis?.matchScore ?? rubric.score ?? 0}
          scoreBeforeCap={rubric.scoreBeforeCap}
          correctedCount={countRegisterCorrections(rubric)}
          cvFileName={cvFileName}
          onVerdictChange={onRecruiterVerdict}
          onResetCorrections={onResetRecruiterVerdicts}
          disabled={registerDisabled}
          matchSheetHref={matchSheetHref}
        />
      ) : null}

      {/* Compétences */}
      {(rubric ? showDetails && listedSkills.length > 0 : showVerdict) ? (
      <Panel aria-labelledby="analysis-skills-heading">
        <PanelHeader
          id="analysis-skills-heading"
          icon={Wrench}
          title={rubric ? 'Autres compétences relevées' : 'Compétences'}
          count={formatStrongSkillsCount(countStrongSkills(listedSkills))}
          description={rubric ? 'Hors barème de la mission : elles ne comptent pas dans le score.' : undefined}
        />
        <PanelBody padded={skillsStatus !== 'done'}>
          <SectionShell status={skillsStatus} label="Analyse des compétences…">
            {listedSkills.length === 0 ? (
              <p className="px-4 py-3 text-sm text-muted-foreground">Aucune compétence évaluée.</p>
            ) : (
              /* r32 : chaque compétence est un point relu comme dans la fenêtre du héros de la
                 landing : pastille, compétence, commentaire, la citation du CV sur une ligne. */
              <ul className="divide-y divide-border">
                {listedSkills.map((sm, i) => (
                  <SkillPoint key={`${sm.skill ?? ''}-${i}`} skill={sm} cvFileName={cvFileName} />
                ))}
              </ul>
            )}
          </SectionShell>
        </PanelBody>
      </Panel>
      ) : null}

      {/* Expériences */}
      {showDetails ? (
      <Panel aria-labelledby="analysis-experiences-heading">
        <PanelHeader
          id="analysis-experiences-heading"
          icon={Briefcase}
          title="Expériences"
          count={experiences.length > 0 ? experiences.length : undefined}
        />
        <PanelBody padded={experiencesStatus !== 'done'}>
          <SectionShell status={experiencesStatus} label="Analyse des expériences…">
            {experiences.length === 0 ? (
              <p className="px-4 py-3 text-sm text-muted-foreground">Aucune expérience évaluée.</p>
            ) : (
              <ul className="divide-y divide-border">
                {experiences.map((er, i) => {
                  const badge = experienceRelevanceBadge(er.relevance);
                  return (
                    <li key={i} className="px-4 py-3">
                      <div className="flex items-start justify-between gap-4">
                        <p className="min-w-0 flex-1 text-sm font-medium text-foreground">{er.experience}</p>
                        {badge ? <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge> : null}
                      </div>
                      {er.comment ? (
                        <p className="mt-1 text-sm text-muted-foreground">{er.comment}</p>
                      ) : null}
                      {er.note ? (
                        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{er.note}</p>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </SectionShell>
        </PanelBody>
      </Panel>

      ) : null}

      {/* Lacunes */}
      {showDetails ? (
      <Panel aria-labelledby="analysis-gaps-heading">
        <PanelHeader
          id="analysis-gaps-heading"
          icon={AlertTriangle}
          title="Lacunes"
          count={formatCount(gaps.length, 'lacune', 'lacunes')}
        />
        <PanelBody padded={gapsStatus !== 'done'}>
          <SectionShell status={gapsStatus} label="Identification des lacunes…">
            {gaps.length === 0 ? (
              <p className="px-4 py-3 text-sm text-muted-foreground">Aucune lacune relevée.</p>
            ) : (
              <ul className="divide-y divide-border">
                {gaps.map((gapItem, i) => (
                  <li key={i} className="px-4 py-3">
                    <p className="text-sm text-foreground">
                      {typeof gapItem === 'string' ? gapItem : gapItem.gap}
                    </p>
                    {typeof gapItem !== 'string' && gapItem.note ? (
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{gapItem.note}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </SectionShell>
        </PanelBody>
      </Panel>
      ) : null}
    </div>
  );
}
