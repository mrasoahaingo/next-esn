'use client';

import { useCallback, useId, useRef, useState } from 'react';
import { Check, MessageSquare, NotebookPen, X } from 'lucide-react';
import type { PositioningAnalysis } from '@/lib/schema';
import type { PositioningRecruiterAnswerEntry } from '@/lib/services/positioning.service';
import {
  POSITIONING_ANALYSIS_FREEFORM_CANDIDATE_KEY,
  POSITIONING_ANALYSIS_FREEFORM_CLIENT_KEY,
} from '@/lib/services/positioning.service';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Panel, PanelBody, PanelHeader } from '@/components/app/panel';
import { cn } from '@/lib/utils';
import { countEntriesNotInSnapshot, isEntryInSnapshot } from './questions-panel.utils';

type EntriesByKey = Record<string, PositioningRecruiterAnswerEntry[]>;

interface QuestionsPanelProps {
  analysis: Partial<PositioningAnalysis> | null;
  onReAnalyze?: () => void;
  /** Pourquoi « Relancer l'analyse » est indisponible (info-bulle) ; `null` : disponible. */
  reAnalyzeDisabledReason?: string | null;
  recruiterAnswerEntries: EntriesByKey;
  appendRecruiterAnswer: (key: string, text: string) => void;
  removeRecruiterAnswerEntry: (key: string, entryId: string) => void;
  restoreRecruiterAnswerEntry: (key: string, entry: PositioningRecruiterAnswerEntry) => void;
  /**
   * Notes qui ont servi au dernier calcul du score (`analysis_recruiter_answers`).
   * `null` quand l'analyse n'en a pas gardé trace : on ne dit alors rien du score note par note.
   */
  analysisSnapshotRecruiterEntries: EntriesByKey | null;
}

type Audience = 'candidat' | 'client';

type RemovedNote = { key: string; entry: PositioningRecruiterAnswerEntry };

const SHORT_DAY = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
const SHORT_TIME = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' });

/** « 7 déc. 16:12 ». */
function formatEntryDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : `${SHORT_DAY.format(d)} ${SHORT_TIME.format(d)}`;
}

function noteCount(n: number): string {
  return `${n} note${n > 1 ? 's' : ''}`;
}

// ─── Une note ─────────────────────────────────────────────────────────────

function NoteItem({
  entry,
  inScore,
  onRemove,
}: {
  entry: PositioningRecruiterAnswerEntry;
  /** `true` / `false` : la note compte / ne compte pas encore ; `null` : inconnu. */
  inScore: boolean | null;
  onRemove: () => void;
}) {
  const pending = inScore === false;
  return (
    <li
      className={cn(
        'flex items-start gap-2 border-l-2 pl-3',
        pending ? 'border-warning-vivid' : 'border-border',
      )}
    >
      <div className="min-w-0 flex-1 py-0.5">
        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
          {entry.text}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          <time dateTime={entry.createdAt} className="font-mono tabular-nums">
            {formatEntryDate(entry.createdAt)}
          </time>
          {pending ? (
            <span className="text-warning"> · Pas encore dans le score</span>
          ) : inScore ? (
            <span> · Dans le score</span>
          ) : null}
        </p>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-11 shrink-0 text-muted-foreground hover:text-foreground sm:size-8"
        aria-label={`Retirer la note du ${formatEntryDate(entry.createdAt)}`}
        onClick={onRemove}
      >
        <X className="size-4" aria-hidden />
      </Button>
    </li>
  );
}

// ─── Une question (ou un contexte libre) ──────────────────────────────────

function QuestionBlock({
  questionKey,
  label,
  context,
  kind,
  entries,
  snapshot,
  placeholder,
  removed,
  onAppend,
  onRemove,
  onUndo,
}: {
  questionKey: string;
  label: string;
  context: string;
  kind: 'question' | 'free';
  entries: PositioningRecruiterAnswerEntry[];
  snapshot: EntriesByKey | null;
  placeholder: string;
  /** La note retirée en dernier, si elle venait de ce bloc. */
  removed: RemovedNote | null;
  onAppend: (key: string, text: string) => void;
  onRemove: (key: string, entry: PositioningRecruiterAnswerEntry) => void;
  onUndo: () => void;
}) {
  const uid = useId();
  const labelId = `${uid}-label`;
  const contextId = `${uid}-context`;
  const hintId = `${uid}-hint`;
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState('');
  const answered = entries.length > 0;

  const submit = () => {
    const t = draft.trim();
    if (!t) return;
    onAppend(questionKey, t);
    setDraft('');
    fieldRef.current?.focus();
  };

  return (
    <li className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 px-4 py-4">
      {/* Repère d'état : « ? » à traiter, coche traitée ; crayon pour le contexte libre. */}
      <span className="mt-0.5 flex size-5 items-center justify-center">
        {kind === 'free' ? (
          <NotebookPen className="size-4 text-muted-foreground" aria-hidden />
        ) : answered ? (
          <span className="flex size-5 items-center justify-center rounded-full border border-success-edge bg-success-soft text-success">
            <Check className="size-3" strokeWidth={3} aria-hidden />
            <span className="sr-only">Traitée</span>
          </span>
        ) : (
          <span className="flex size-5 items-center justify-center rounded-full border border-dashed border-muted-foreground/50 font-mono text-xs text-muted-foreground">
            <span aria-hidden>?</span>
            <span className="sr-only">À traiter</span>
          </span>
        )}
      </span>

      <div className="min-w-0 space-y-2.5">
        <div>
          <p id={labelId} className="text-sm font-medium leading-snug text-foreground">
            {label}
          </p>
          <p id={contextId} className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {context}
          </p>
        </div>

        {entries.length > 0 ? (
          <ul className="space-y-2" aria-label={`Notes : ${label}`}>
            {entries.map((entry) => (
              <NoteItem
                key={entry.id}
                entry={entry}
                inScore={snapshot ? isEntryInSnapshot(snapshot, questionKey, entry) : null}
                onRemove={() => onRemove(questionKey, entry)}
              />
            ))}
          </ul>
        ) : null}

        {removed ? (
          <p role="status" className="flex items-center gap-1 text-xs text-muted-foreground">
            Note retirée.
            <Button
              type="button"
              variant="link"
              size="xs"
              className="h-auto px-1 py-0.5 text-xs"
              onClick={onUndo}
              // Le bouton qui avait le focus a disparu avec la note : le focus vient ici.
              autoFocus
            >
              Annuler
            </Button>
          </p>
        ) : null}

        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
          <Textarea
            ref={fieldRef}
            rows={1}
            value={draft}
            onChange={(ev) => setDraft(ev.target.value)}
            onKeyDown={(ev) => {
              if (ev.key === 'Enter' && (ev.metaKey || ev.ctrlKey)) {
                ev.preventDefault();
                submit();
              }
            }}
            placeholder={answered ? 'Compléter…' : placeholder}
            aria-labelledby={labelId}
            aria-describedby={`${contextId} ${hintId}`}
            aria-keyshortcuts="Control+Enter Meta+Enter"
            autoComplete="off"
            className="max-h-48 min-h-11 w-full resize-none py-2 sm:min-h-9 sm:py-1.5"
          />
          <Button
            type="button"
            variant="outline"
            className="h-11 sm:h-9"
            disabled={!draft.trim()}
            onClick={submit}
            aria-describedby={labelId}
          >
            Ajouter
          </Button>
        </div>
        <p
          id={hintId}
          className={cn(
            'text-xs text-muted-foreground [@media(pointer:coarse)]:hidden',
            !draft.trim() && 'sr-only',
          )}
        >
          Ctrl ou ⌘ + Entrée pour ajouter.
        </p>
      </div>
    </li>
  );
}

// ─── Une section (candidat ou client) ─────────────────────────────────────

function AudienceSection({
  audience,
  questions,
  freeKey,
  freeLabel,
  freeContext,
  freePlaceholder,
  entries,
  snapshot,
  removed,
  onAppend,
  onRemove,
  onUndo,
}: {
  audience: Audience;
  questions: { question: string; context: string }[];
  freeKey: string;
  freeLabel: string;
  freeContext: string;
  freePlaceholder: string;
  entries: EntriesByKey;
  snapshot: EntriesByKey | null;
  removed: RemovedNote | null;
  onAppend: (key: string, text: string) => void;
  onRemove: (key: string, entry: PositioningRecruiterAnswerEntry) => void;
  onUndo: () => void;
}) {
  const headingId = `questions-${audience}-heading`;
  const answered = questions.filter((q) => (entries[`${audience}:${q.question}`]?.length ?? 0) > 0).length;
  const blockProps = { snapshot, onAppend, onRemove, onUndo };

  return (
    <section aria-labelledby={headingId} className="min-w-0">
      <div className="flex items-center gap-2 border-y border-border bg-panel-soft px-4 py-2">
        <h3 id={headingId} className="text-xs font-semibold text-foreground">
          {audience === 'candidat' ? 'Au candidat' : 'Au client'}
        </h3>
        {questions.length > 0 ? (
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {answered}/{questions.length}
            <span className="sr-only"> traitées</span>
          </span>
        ) : null}
      </div>
      <ul className="divide-y divide-border">
        {questions.length === 0 ? (
          <li className="px-4 py-3 text-sm text-muted-foreground">
            Aucune question {audience === 'candidat' ? 'pour le candidat' : 'pour le client'}.
          </li>
        ) : (
          questions.map((q, i) => {
            const key = `${audience}:${q.question}`;
            return (
              <QuestionBlock
                key={`${audience}-${i}`}
                questionKey={key}
                label={q.question}
                context={q.context}
                kind="question"
                entries={entries[key] ?? []}
                placeholder="Votre réponse…"
                removed={removed?.key === key ? removed : null}
                {...blockProps}
              />
            );
          })
        )}
        <QuestionBlock
          questionKey={freeKey}
          label={freeLabel}
          context={freeContext}
          kind="free"
          entries={entries[freeKey] ?? []}
          placeholder={freePlaceholder}
          removed={removed?.key === freeKey ? removed : null}
          {...blockProps}
        />
      </ul>
    </section>
  );
}

// ─── Le panneau ───────────────────────────────────────────────────────────

/**
 * Panneau « Questions » : les questions au candidat et au client issues de l'analyse,
 * l'une sous l'autre (le panneau vit dans la colonne 7/12 du diptyque), chacune avec son
 * état (« ? » à traiter, coche traitée) et ses notes. Chaque note dit si elle compte déjà
 * dans le score ; l'en-tête compte celles qui n'y sont pas et propose de relancer.
 * Retirer une note est réversible : « Annuler » à sa place, pas de dialogue.
 */
export function QuestionsPanel({
  analysis,
  onReAnalyze,
  reAnalyzeDisabledReason = null,
  recruiterAnswerEntries,
  appendRecruiterAnswer,
  removeRecruiterAnswerEntry,
  restoreRecruiterAnswerEntry,
  analysisSnapshotRecruiterEntries: snapshot,
}: QuestionsPanelProps) {
  const [removed, setRemoved] = useState<RemovedNote | null>(null);
  const [announcement, setAnnouncement] = useState('');

  const candidateQuestions = analysis?.candidateQuestions ?? [];
  const clientQuestions = analysis?.clientQuestions ?? [];
  const total = candidateQuestions.length + clientQuestions.length;
  const answered =
    candidateQuestions.filter((q) => recruiterAnswerEntries[`candidat:${q.question}`]?.length).length +
    clientQuestions.filter((q) => recruiterAnswerEntries[`client:${q.question}`]?.length).length;
  const pending = snapshot ? countEntriesNotInSnapshot(recruiterAnswerEntries, snapshot) : 0;
  const hasAnyNote = Object.values(recruiterAnswerEntries).some((l) => l?.length);

  const description =
    pending > 0
      ? `${noteCount(pending)} ${pending > 1 ? 'ne sont' : 'n’est'} pas encore dans le score : relancez l’analyse pour ${pending > 1 ? 'les ' : 'l’'}intégrer.`
      : answered < total
        ? 'Répondez à ce que vous savez déjà ; vos notes entrent dans le score à la prochaine analyse.'
        : hasAnyNote && snapshot
          ? 'Toutes les questions sont traitées et vos notes comptent dans le score.'
          : 'Vos notes entrent dans le score à la prochaine analyse.';

  const handleAppend = useCallback(
    (key: string, text: string) => {
      appendRecruiterAnswer(key, text);
      setRemoved(null);
      setAnnouncement('Note ajoutée. Elle entrera dans le score à la prochaine analyse.');
    },
    [appendRecruiterAnswer],
  );

  const handleRemove = useCallback(
    (key: string, entry: PositioningRecruiterAnswerEntry) => {
      removeRecruiterAnswerEntry(key, entry.id);
      setRemoved({ key, entry });
      setAnnouncement('');
    },
    [removeRecruiterAnswerEntry],
  );

  const handleUndo = useCallback(() => {
    if (!removed) return;
    restoreRecruiterAnswerEntry(removed.key, removed.entry);
    setRemoved(null);
    setAnnouncement('Note rétablie.');
  }, [removed, restoreRecruiterAnswerEntry]);

  const sectionProps = {
    entries: recruiterAnswerEntries,
    snapshot,
    removed,
    onAppend: handleAppend,
    onRemove: handleRemove,
    onUndo: handleUndo,
  };

  const reAnalyzeButton = onReAnalyze ? (
    <Button
      variant="outline"
      size="sm"
      onClick={onReAnalyze}
      disabled={reAnalyzeDisabledReason != null}
    >
      Relancer l’analyse
    </Button>
  ) : null;

  return (
    <Panel aria-labelledby="questions-heading">
      <PanelHeader
        id="questions-heading"
        icon={MessageSquare}
        title="Questions"
        count={total > 0 ? `${answered}/${total}` : undefined}
        description={
          <span className={cn(pending > 0 && 'text-warning')}>{description}</span>
        }
        actions={
          reAnalyzeButton && reAnalyzeDisabledReason ? (
            <Tooltip>
              <TooltipTrigger render={<span className="inline-flex" tabIndex={0} />}>
                {reAnalyzeButton}
              </TooltipTrigger>
              <TooltipContent side="bottom">{reAnalyzeDisabledReason}</TooltipContent>
            </Tooltip>
          ) : (
            reAnalyzeButton
          )
        }
      />
      <PanelBody padded={false} className="-mt-px">
        <AudienceSection
          audience="candidat"
          questions={candidateQuestions}
          freeKey={POSITIONING_ANALYSIS_FREEFORM_CANDIDATE_KEY}
          freeLabel="Autre précision sur le candidat"
          freeContext="Ce que les questions ne couvrent pas : profil, disponibilité, contraintes."
          freePlaceholder="Une précision sur le candidat…"
          {...sectionProps}
        />
        <AudienceSection
          audience="client"
          questions={clientQuestions}
          freeKey={POSITIONING_ANALYSIS_FREEFORM_CLIENT_KEY}
          freeLabel="Autre précision sur la mission"
          freeContext="Ce que la fiche ne dit pas : environnement, attentes du client, rythme."
          freePlaceholder="Une précision sur la mission…"
          {...sectionProps}
        />
        <p className="sr-only" aria-live="polite">
          {announcement}
        </p>
      </PanelBody>
    </Panel>
  );
}
