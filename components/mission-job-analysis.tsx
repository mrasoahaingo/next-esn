'use client';

import { Fragment, useMemo, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@clerk/nextjs';
import { BookOpen, CheckCircle2, ListChecks, SlidersHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Panel, PanelBody, PanelHeader } from '@/components/app/panel';
import { StatusBadge } from '@/components/app/status-badge';
import { PanelEmpty } from '@/components/dashboard/panel-empty';
import { RISE, Resolved } from '@/components/app/resolved';
import { useFlipRows } from '@/lib/hooks/useFlipRows';
import { cn } from '@/lib/utils';
import type {
  JobPostingAnalysis,
  JobPostingKeyPointExplain,
  JobPostingKeyPointAspect,
  JobPostingRequirementTier,
} from '@/lib/schema';
import { jobPostingAspectLabel } from '@/lib/services/job-posting-analysis.service';
import { normalizeSkillKey } from '@/lib/utils/skill-key';
import { queryKeys } from '@/lib/queries/keys';
import { useAdjustMissionRubric } from '@/lib/queries/missions';
import { assessRubricSolidity, clientQuestions } from '@/lib/services/rubric-solidity';
import {
  defaultDraftPoints,
  initialRubricDraft,
  rubricDraftAdjustments,
  rubricDraftError,
  rubricDraftTotal,
  type RubricDraft,
  type RubricDraftRow,
} from '@/lib/services/rubric-adjustment';
import { RubricSolidityBand } from '@/components/missions/rubric-solidity-band';
import {
  EVIDENCE_TYPE_LABEL,
  REQUIREMENT_TIER_LABEL,
  REQUIREMENT_TIER_TONE,
  formatRubricAdjustedDate,
  formatWeight,
  groupKeyPointsByCategory,
  type JobKeyPoint,
} from '@/components/missions/mission-format';

export interface MissionJobAnalysisProps {
  missionId: string;
  /** Analyse affichée (persistée ou en cours de flux), fournie par `useMissionJobAnalysis`. */
  analysis: Partial<JobPostingAnalysis> | null;
  isStreaming: boolean;
  /** Clés skills marquées « comprises » par le recruteur (toutes missions de l’org). */
  global_skill_keys_understood: string[];
  /** La fiche est vide ou pas encore analysée : le panneau invite. */
  onAnalyze?: () => void;
  canAnalyze?: boolean;
  /** Intitulé et client : nomment la mission dans le message au client. */
  mission?: { title?: string | null; company?: string | null };
  /** Texte de la fiche : sa longueur entre dans la solidité du barème. */
  jobDescription?: string | null;
}

/** Les niveaux d'exigence proposés à l'ajustement, du plus fort au plus faible. */
const TIER_OPTIONS: ReadonlyArray<JobPostingRequirementTier> = ['hard_constraint', 'must_have', 'should_have', 'nice_to_have'];
const DRAFT_TIER_LABEL: Record<RubricDraftRow['tier'], string> = { ...REQUIREMENT_TIER_LABEL, none: 'Hors barème' };

const SKELETON = 'motion-reduce:animate-none';
const HEAD = 'h-9 text-xs text-muted-foreground';

/** Largeurs des barres du squelette : libellé, rôle, par rang (la géométrie du tableau, gold « loading »). */
const SKELETON_ROWS: ReadonlyArray<{ label: number; role: number }> = [
  { label: 168, role: 288 },
  { label: 196, role: 240 },
  { label: 144, role: 304 },
  { label: 176, role: 224 },
];

/**
 * Le tableau des points clés avant le premier point (r35, la scène 02 de la
 * landing) : son en-tête réel, puis des lignes à la géométrie des vraies, avec
 * leur rang en mono, des barres à la place du libellé et du rôle, une
 * pastille vide à la place du palier. Les vraies lignes prennent la place.
 */
function KeyPointsSkeleton(): React.JSX.Element {
  return (
    <Table aria-hidden>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className={`${HEAD} w-full pl-4`}>Point clé</TableHead>
          <TableHead className={HEAD}>Importance</TableHead>
          <TableHead className={`${HEAD} hidden lg:table-cell`}>Preuve attendue</TableHead>
          <TableHead className={`${HEAD} text-center`}>Compris</TableHead>
          <TableHead className={`${HEAD} pr-3 text-right`} />
        </TableRow>
      </TableHeader>
      <TableBody>
        {SKELETON_ROWS.map((row, i) => (
          <TableRow key={i} className="align-top hover:bg-transparent">
            <TableCell className="max-w-0 py-3 pl-4">
              <div className="flex flex-col gap-2">
                <Skeleton className={`h-3.5 ${SKELETON}`} style={{ width: `min(${row.label}px, 100%)` }} />
                <Skeleton className={`h-3 ${SKELETON}`} style={{ width: `min(${row.role}px, 100%)` }} />
              </div>
            </TableCell>
            <TableCell className="py-3">
              <span className="flex items-center gap-1.5">
                <span className="font-mono text-xs tabular-nums text-muted-foreground">#{i + 1}</span>
                <Skeleton className={`h-5 w-22 rounded-full ${SKELETON}`} />
              </span>
            </TableCell>
            <TableCell className="hidden py-3 lg:table-cell">
              <Skeleton className={`h-3 w-16 ${SKELETON}`} />
            </TableCell>
            <TableCell className="py-3 text-center">
              <span className="inline-block size-4 rounded-[4px] border border-input" />
            </TableCell>
            <TableCell className="py-3 pr-3" />
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/**
 * Panneau « Points clés et barème » : les critères tirés de la fiche, en tableau
 * groupé par catégorie (point clé et son rôle, importance et niveau d'exigence,
 * preuve attendue, « Compris », explication). Le flux d'analyse vit dans
 * `useMissionJobAnalysis` ; ici restent la mutation « compris » et le dialogue
 * d'explication, inchangés.
 */
export function MissionJobAnalysis({
  missionId,
  analysis,
  isStreaming,
  global_skill_keys_understood,
  onAnalyze,
  canAnalyze = true,
  mission,
  jobDescription,
}: MissionJobAnalysisProps): React.JSX.Element {
  const queryClient = useQueryClient();
  const { orgId } = useAuth();

  const invalidate = () => {
    const oid = orgId ?? '';
    queryClient.invalidateQueries({ queryKey: queryKeys.missions.detail(oid, missionId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.missions.list(oid) });
    queryClient.invalidateQueries({ queryKey: queryKeys.recruiterSkills.all(oid) });
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all(oid) });
    queryClient.invalidateQueries({ queryKey: queryKeys.orgRecruiterSkills.all(oid) });
  };

  const keyPointsByCategory = useMemo(() => groupKeyPointsByCategory(analysis?.keyPoints), [analysis?.keyPoints]);

  // r35 (la scène 02 de la landing) : pendant le flux, les points arrivent par importance et
  // les groupes se reclassent ; chaque ligne glisse vers son rang (data-flip-key).
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  useFlipRows(
    bodyRef,
    keyPointsByCategory.flatMap(([category, points]) => [`cat:${category}`, ...points.map((p) => `kp:${p.id}`)]),
  );

  const totalPoints = analysis?.keyPoints?.length ?? 0;

  const toggleUnderstood = useMutation({
    mutationFn: async ({ pointId, understood }: { pointId: string; understood: boolean }) => {
      const res = await fetch(`/api/missions/${missionId}/key-point-understood`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pointId, understood }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error ?? 'Échec');
      }
    },
    onSuccess: () => {
      invalidate();
    },
  });

  const [explainOpen, setExplainOpen] = useState(false);
  const [explainLoading, setExplainLoading] = useState(false);
  const [explainData, setExplainData] = useState<JobPostingKeyPointExplain | null>(null);
  const [explainLabel, setExplainLabel] = useState<string | null>(null);
  const [explainCache, setExplainCache] = useState<Record<string, JobPostingKeyPointExplain>>({});

  const openExplain = async (kp: JobKeyPoint) => {
    const pointId = kp.id;
    setExplainLabel(kp.label);
    const cached = explainCache[pointId] ?? analysis?.keyPointExplanations?.[pointId];
    if (cached) {
      setExplainData(cached);
      setExplainLoading(false);
      setExplainOpen(true);
      return;
    }

    setExplainOpen(true);
    setExplainData(null);
    setExplainLoading(true);
    try {
      const res = await fetch(`/api/missions/${missionId}/key-points/${encodeURIComponent(pointId)}/explain`, {
        method: 'POST',
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error ?? 'Erreur');
      }
      const data = (await res.json()) as JobPostingKeyPointExplain;
      setExplainData(data);
      setExplainCache((prev) => ({ ...prev, [pointId]: data }));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur');
      setExplainOpen(false);
    } finally {
      setExplainLoading(false);
    }
  };

  const showTable = keyPointsByCategory.length > 0;

  // ─── Solidité du barème et ajustement (phase 18) ───────────────────────────
  const solidity = useMemo(
    () => (isStreaming ? null : assessRubricSolidity({ jobAnalysis: analysis, jobDescription })),
    [isStreaming, analysis, jobDescription],
  );
  const questions = useMemo(() => (solidity ? clientQuestions(analysis, solidity) : []), [analysis, solidity]);

  const adjustRubric = useAdjustMissionRubric();
  const [draft, setDraft] = useState<RubricDraft | null>(null);
  // Une nouvelle analyse refait le barème : la saisie en cours ne vaut plus rien.
  const [draftStreaming, setDraftStreaming] = useState(isStreaming);
  if (draftStreaming !== isStreaming) {
    setDraftStreaming(isStreaming);
    if (isStreaming) setDraft(null);
  }
  const editing = draft !== null && !isStreaming;
  const keyPoints = analysis?.keyPoints;
  const adjustments = useMemo(
    () => (draft && keyPoints ? rubricDraftAdjustments(keyPoints, draft) : []),
    [draft, keyPoints],
  );
  const draftError = draft ? rubricDraftError(draft) : null;
  const draftTotal = draft ? rubricDraftTotal(draft) : 0;
  const adjustedOn = formatRubricAdjustedDate(analysis?.rubricAdjustedAt);

  const setDraftRow = (id: string, patch: Partial<RubricDraftRow>): void => {
    setDraft((current) => (current ? { ...current, [id]: { ...current[id], ...patch } } : current));
  };
  const setDraftTier = (id: string, tier: RubricDraftRow['tier']): void => {
    setDraft((current) => {
      if (!current) return current;
      const row = current[id];
      const weighted = tier !== 'none' && tier !== 'hard_constraint';
      // Un critère qui entre dans le score reçoit la moyenne des autres, à corriger au besoin.
      const points = weighted ? row.points.trim() || defaultDraftPoints(current) : row.points;
      return { ...current, [id]: { tier, points } };
    });
  };
  const saveDraft = (): void => {
    if (!draft || draftError || adjustments.length === 0) return;
    adjustRubric.mutate(
      { missionId, keyPoints: adjustments },
      {
        onSuccess: (result) => {
          setDraft(null);
          if (!result.changed) {
            toast.info('Barème inchangé.');
            return;
          }
          const moved = result.scoreChanges.length;
          const recalculated =
            result.positioningsUpdated === 0
              ? 'Aucun positionnement à recalculer.'
              : `${result.positioningsUpdated} positionnement${result.positioningsUpdated > 1 ? 's' : ''} recalculé${result.positioningsUpdated > 1 ? 's' : ''}, ${moved === 0 ? 'aucun score ne change' : `${moved} score${moved > 1 ? 's' : ''} modifié${moved > 1 ? 's' : ''}`}.`;
          const stale =
            result.positioningsStale > 0
              ? ` ${result.positioningsStale} positionnement${result.positioningsStale > 1 ? 's jugés' : ' jugé'} sur un ancien barème : relancez ${result.positioningsStale > 1 ? 'leur' : 'son'} analyse.`
              : '';
          toast.success(`Barème enregistré. ${recalculated}${stale}`);
        },
        onError: (error) => toast.error(error instanceof Error ? error.message : 'Le barème n’a pas pu être enregistré.'),
      },
    );
  };

  return (
    <Panel aria-labelledby="key-points-title">
      <PanelHeader
        id="key-points-title"
        icon={ListChecks}
        title="Points clés et barème"
        count={totalPoints > 0 ? totalPoints : undefined}
        description={
          !showTable
            ? undefined
            : editing
              ? 'Changez le niveau d’exigence ou les points d’un critère. À l’enregistrement, les positionnements de la mission sont recalculés sans nouvelle analyse.'
              : adjustedOn
                ? `Barème ajusté le ${adjustedOn} : une nouvelle analyse de la fiche le remplacera.`
                : 'Cochez « Compris » pour les critères que vous maîtrisez : ils le restent sur toutes les missions.'
        }
        actions={
          isStreaming ? (
            <StatusBadge tone="info" pulse>
              En cours
            </StatusBadge>
          ) : editing ? (
            <>
              <span className="font-mono text-xs tabular-nums text-muted-foreground" aria-live="polite">
                {draftTotal === 100 ? '100 points' : `${draftTotal} points, ramenés à 100`}
              </span>
              <Button type="button" variant="ghost" size="sm" onClick={() => setDraft(null)} disabled={adjustRubric.isPending}>
                Annuler
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={saveDraft}
                disabled={adjustRubric.isPending || adjustments.length === 0 || draftError !== null}
                title={draftError ?? (adjustments.length === 0 ? 'Aucun changement à enregistrer.' : undefined)}
              >
                {adjustRubric.isPending ? <Spinner data-icon="inline-start" /> : null}
                Enregistrer
              </Button>
            </>
          ) : showTable && keyPoints ? (
            <Button type="button" variant="outline" size="sm" onClick={() => setDraft(initialRubricDraft(keyPoints))}>
              <SlidersHorizontal data-icon="inline-start" />
              Ajuster le barème
            </Button>
          ) : undefined
        }
      />
      <PanelBody padded={false}>
        {showTable && solidity ? (
          <RubricSolidityBand
            solidity={solidity}
            questions={questions}
            mission={mission ?? {}}
            className="border-b border-(--glass-line)"
          />
        ) : null}
        {editing && draftError ? (
          <p role="alert" className="border-b border-(--glass-line) px-4 py-2 text-xs text-destructive">
            {draftError}
          </p>
        ) : null}
        {showTable ? (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={`${HEAD} w-full pl-4`}>Point clé</TableHead>
                <TableHead className={HEAD}>Importance</TableHead>
                <TableHead className={`${HEAD} hidden lg:table-cell`}>Preuve attendue</TableHead>
                <TableHead className={`${HEAD} text-center`}>Compris</TableHead>
                <TableHead className={`${HEAD} pr-3 text-right`}>
                  <span className="sr-only">Expliquer</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody ref={bodyRef}>
              {keyPointsByCategory.map(([category, points]) => (
                <Fragment key={category}>
                  <TableRow data-flip-key={`cat:${category}`} className={cn('bg-muted/40 hover:bg-muted/40', isStreaming && RISE)}>
                    <TableCell colSpan={5} className="py-1.5 pl-4">
                      <span className="text-xs font-semibold text-foreground">{category}</span>
                      <span className="ml-2 font-mono text-xs tabular-nums text-muted-foreground">{points.length}</span>
                    </TableCell>
                  </TableRow>
                  {points.map((kp) => {
                    const aspect = (kp.aspect ?? 'other') as JobPostingKeyPointAspect;
                    const skillKey = kp.canonicalSkillKey?.trim() ? normalizeSkillKey(kp.canonicalSkillKey) : kp.id;
                    const understood = global_skill_keys_understood.includes(skillKey);
                    const weight = kp.requirementTier !== 'hard_constraint' ? formatWeight(kp.importanceWeight) : null;
                    const checkboxId = `understood-${kp.id}`;
                    const draftRow = editing ? draft?.[kp.id] : undefined;
                    const draftWeighted = !!draftRow && draftRow.tier !== 'none' && draftRow.tier !== 'hard_constraint';
                    return (
                      <TableRow key={kp.id} data-flip-key={`kp:${kp.id}`} className={cn('align-top hover:bg-muted/50', isStreaming && RISE)}>
                        <TableCell className="max-w-0 whitespace-normal py-2.5 pl-4">
                          <div className="flex flex-col gap-0.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-sm font-medium text-foreground">{kp.label}</span>
                              <span className="text-xs text-muted-foreground">{jobPostingAspectLabel(aspect)}</span>
                              {understood ? (
                                <StatusBadge tone="ok" className="h-5">
                                  <CheckCircle2 className="size-3" aria-hidden />
                                  Assimilé
                                </StatusBadge>
                              ) : null}
                            </div>
                            {kp.roleInMission ? (
                              <p className="text-xs leading-relaxed text-muted-foreground">{kp.roleInMission}</p>
                            ) : null}
                            {kp.valueSought?.trim() ? (
                              <p className="text-xs text-foreground">
                                <span className="text-muted-foreground">Exigence : </span>
                                {kp.valueSought}
                              </p>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell className="py-2.5">
                          {draftRow ? (
                            <div className="flex flex-col items-start gap-1.5">
                              <Select
                                value={draftRow.tier}
                                onValueChange={(value: string | null) => {
                                  if (value) setDraftTier(kp.id, value as RubricDraftRow['tier']);
                                }}
                                disabled={adjustRubric.isPending}
                              >
                                <SelectTrigger size="sm" className="h-8 w-36 text-xs" aria-label={`Niveau d’exigence : ${kp.label}`}>
                                  <SelectValue>{(value: string) => DRAFT_TIER_LABEL[value as RubricDraftRow['tier']] ?? value}</SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                  {draftRow.tier === 'none' ? <SelectItem value="none">{DRAFT_TIER_LABEL.none}</SelectItem> : null}
                                  {TIER_OPTIONS.map((tier) => (
                                    <SelectItem key={tier} value={tier}>
                                      {REQUIREMENT_TIER_LABEL[tier]}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              {draftWeighted ? (
                                <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                  <Input
                                    type="number"
                                    inputMode="numeric"
                                    min={1}
                                    max={100}
                                    step={1}
                                    value={draftRow.points}
                                    onChange={(event) => setDraftRow(kp.id, { points: event.target.value })}
                                    disabled={adjustRubric.isPending}
                                    aria-label={`Points : ${kp.label}`}
                                    className="h-8 w-16 px-2 text-sm tabular-nums"
                                  />
                                  points
                                </label>
                              ) : null}
                            </div>
                          ) : (
                          <div className="flex flex-col items-start gap-1">
                            <span className="flex items-center gap-1.5">
                              <span className="font-mono text-xs tabular-nums text-muted-foreground">#{kp.importanceRank}</span>
                              {/* Le palier se pose un temps après le texte : une pastille vide tant qu'il n'est pas là. */}
                              {kp.requirementTier ? (
                                <Resolved live={isStreaming} className="flex">
                                  <StatusBadge tone={REQUIREMENT_TIER_TONE[kp.requirementTier]}>
                                    {REQUIREMENT_TIER_LABEL[kp.requirementTier]}
                                  </StatusBadge>
                                </Resolved>
                              ) : isStreaming ? (
                                <Skeleton className={`h-5 w-22 rounded-full ${SKELETON}`} aria-hidden />
                              ) : null}
                            </span>
                            {weight ? (
                              <span className="font-mono text-xs tabular-nums text-muted-foreground">poids {weight}</span>
                            ) : null}
                          </div>
                          )}
                        </TableCell>
                        <TableCell className="hidden py-2.5 text-xs text-muted-foreground lg:table-cell">
                          {kp.evidenceTypeExpected ? EVIDENCE_TYPE_LABEL[kp.evidenceTypeExpected] : '—'}
                        </TableCell>
                        <TableCell className="py-2.5 text-center">
                          <Checkbox
                            id={checkboxId}
                            aria-label={`Compris : ${kp.label}`}
                            checked={understood}
                            onCheckedChange={(v) => toggleUnderstood.mutate({ pointId: kp.id, understood: v === true })}
                            disabled={toggleUnderstood.isPending}
                          />
                        </TableCell>
                        <TableCell className="py-2 pr-3 text-right">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            title="Explication contextualisée à cette fiche de poste"
                            aria-label={`Expliquer ${kp.label}`}
                            onClick={() => openExplain(kp)}
                          >
                            <BookOpen data-icon="inline-start" />
                            Expliquer
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </Fragment>
              ))}
            </TableBody>
          </Table>
        ) : isStreaming ? (
          <KeyPointsSkeleton />
        ) : (
          <PanelEmpty
            icon={ListChecks}
            title="Aucun point clé pour l’instant."
            description="Les critères, leur importance et leur barème viennent de l’analyse de la fiche."
            action={
              <Button type="button" variant="outline" size="sm" onClick={onAnalyze} disabled={!canAnalyze || !onAnalyze}>
                Analyser la fiche
              </Button>
            }
          />
        )}
      </PanelBody>

      <Dialog
        open={explainOpen}
        onOpenChange={(o) => {
          setExplainOpen(o);
          if (!o) setExplainData(null);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg" showCloseButton>
          <DialogHeader>
            <DialogTitle>{explainLabel ?? 'Point clé'}</DialogTitle>
            <DialogDescription>Explication contextualisée à cette fiche de poste.</DialogDescription>
          </DialogHeader>
          {explainLoading ? (
            <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground" aria-live="polite">
              <Spinner />
              Génération…
            </div>
          ) : null}
          {!explainLoading && explainData ? (
            <div className="divide-y divide-border text-sm">
              <section className="flex flex-col gap-1 pb-4">
                <h4 className="text-xs font-semibold text-foreground">Définition</h4>
                <p className="whitespace-pre-wrap text-foreground">{explainData.definition}</p>
              </section>
              <section className="flex flex-col gap-1 py-4">
                <h4 className="text-xs font-semibold text-foreground">Dans cette mission</h4>
                <p className="whitespace-pre-wrap text-foreground">{explainData.usageInMission}</p>
              </section>
              <section className="flex flex-col gap-1 py-4">
                <h4 className="text-xs font-semibold text-foreground">Questions au candidat</h4>
                <ul className="flex flex-col gap-1 text-muted-foreground">
                  {explainData.candidateQuestions.map((q, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="mt-[0.5rem] size-1 shrink-0 rounded-full bg-current opacity-60" aria-hidden />
                      <span>{q}</span>
                    </li>
                  ))}
                </ul>
              </section>
              <section className="flex flex-col gap-2 pt-4">
                <h4 className="text-xs font-semibold text-foreground">Réponses attendues</h4>
                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-xs">
                  <dt className="font-medium text-foreground">Débutant</dt>
                  <dd className="text-muted-foreground">{explainData.expectedAnswers.debutant}</dd>
                  <dt className="font-medium text-foreground">Confirmé</dt>
                  <dd className="text-muted-foreground">{explainData.expectedAnswers.confirme}</dd>
                  <dt className="font-medium text-foreground">Senior</dt>
                  <dd className="text-muted-foreground">{explainData.expectedAnswers.senior}</dd>
                </dl>
              </section>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </Panel>
  );
}
