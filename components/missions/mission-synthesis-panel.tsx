"use client";

import type { ReactNode } from "react";
import { RotateCcw, Sparkles } from "lucide-react";
import { Panel, PanelBody, PanelHeader } from "@/components/app/panel";
import { RISE, Resolved } from "@/components/app/resolved";
import { StatusBadge } from "@/components/app/status-badge";
import { PanelEmpty } from "@/components/dashboard/panel-empty";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { AiGenerationInfoIcon } from "@/components/ai/ai-generation-info";
import { cn } from "@/lib/utils";
import { EXPERTISE_BAND_LABEL } from "./mission-format";
import type { MissionJobAnalysisState } from "./use-mission-job-analysis";

function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}): React.JSX.Element {
  return (
    <section className="flex flex-col gap-1.5 py-4">
      <h3 className="text-xs font-semibold text-foreground">{title}</h3>
      {children}
    </section>
  );
}

/**
 * Liste à puces ; `marker="?"` pour les questions à clarifier (le « ? » en mono,
 * comme le rang des points clés) ; `live` : chaque élément monte en fondu à
 * son arrivée pendant le flux.
 */
function BulletList({
  items,
  tone = "muted",
  marker = "dot",
  live = false,
}: {
  items: string[];
  tone?: "muted" | "destructive";
  marker?: "dot" | "?";
  live?: boolean;
}): React.JSX.Element {
  return (
    <ul
      className={
        tone === "destructive"
          ? "flex flex-col gap-1 text-xs text-destructive"
          : "flex flex-col gap-1 text-xs text-muted-foreground"
      }
    >
      {items.map((item, i) => (
        <li key={i} className={cn("flex gap-2", live && RISE)}>
          {marker === "?" ? (
            <span
              className="w-3 shrink-0 font-mono text-xs text-muted-foreground"
              aria-hidden
            >
              ?
            </span>
          ) : (
            <span
              className="mt-[0.45rem] size-1 shrink-0 rounded-full bg-current opacity-60"
              aria-hidden
            />
          )}
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ul>
  );
}

const SKELETON = "motion-reduce:animate-none";

/** Une section en attente, à la géométrie de ce qui vient (r35, gold « loading »). */
function PendingSection({
  title,
  kind,
}: {
  title: string;
  kind: "level" | "lines" | "chips" | "questions";
}): React.JSX.Element {
  return (
    <Section title={title}>
      <div className="flex flex-col gap-1.5" aria-hidden>
        {kind === "level" ? (
          <>
            <span className="flex items-center gap-1.5">
              <Skeleton className={`h-5 w-20 rounded-full ${SKELETON}`} />
              <Skeleton className={`h-3 w-32 ${SKELETON}`} />
            </span>
            <Skeleton className={`mt-1 h-3.5 w-40 ${SKELETON}`} />
            <Skeleton className={`h-3.5 w-full ${SKELETON}`} />
            <Skeleton className={`h-3.5 w-4/5 ${SKELETON}`} />
          </>
        ) : null}
        {kind === "lines" ? (
          <>
            <Skeleton className={`h-3.5 w-full ${SKELETON}`} />
            <Skeleton className={`h-3.5 w-full ${SKELETON}`} />
            <Skeleton className={`h-3.5 w-3/5 ${SKELETON}`} />
          </>
        ) : null}
        {kind === "chips" ? (
          <span className="flex flex-wrap gap-1.5">
            {[64, 48, 80, 56, 72].map((w, i) => (
              <Skeleton
                key={i}
                className={`h-5.5 rounded-md ${SKELETON}`}
                style={{ width: w }}
              />
            ))}
          </span>
        ) : null}
        {kind === "questions" ? (
          <>
            {[82, 64].map((w, i) => (
              <span key={i} className="flex gap-2">
                <span className="w-3 shrink-0 font-mono text-xs text-muted-foreground">
                  ?
                </span>
                <Skeleton
                  className={`h-3 ${SKELETON}`}
                  style={{ width: `${w}%` }}
                />
              </span>
            ))}
          </>
        ) : null}
      </div>
    </Section>
  );
}

/**
 * Panneau « Synthèse » de la mission : ce que l'analyse de la fiche dit du
 * poste, hors points clés (niveau attendu, résumé cadre, mots-clés de matching,
 * questions au client, points de vigilance). Pendant l'analyse (r35, la scène 02
 * de la landing), les sections ont leur place dès le départ, en squelettes à la
 * géométrie de ce qui vient ; chacune se résout à sa place, en fondu montant.
 */
export function MissionSynthesisPanel({
  state,
  hasDescription,
}: {
  state: MissionJobAnalysisState;
  hasDescription: boolean;
}): React.JSX.Element {
  const {
    analysis,
    phase,
    isStreaming,
    models,
    analyze,
    canAnalyze,
    hasPersisted,
  } = state;
  const level = analysis?.expectedExpertiseLevel;
  const showContent = isStreaming || (!!analysis && hasPersisted);
  const relaunchLabel =
    phase === "stale" ? "Relancer l’analyse" : "Réanalyser la fiche";

  const relaunch = (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={analyze}
      disabled={!canAnalyze}
    >
      <RotateCcw data-icon="inline-start" />
      {relaunchLabel}
    </Button>
  );

  return (
    <Panel
      aria-labelledby="mission-synthesis-title"
      aria-busy={isStreaming || undefined}
    >
      <PanelHeader
        id="mission-synthesis-title"
        icon={Sparkles}
        title="Synthèse"
        description={
          phase === "stale"
            ? "La fiche a changé depuis cette analyse."
            : undefined
        }
        actions={
          <>
            <AiGenerationInfoIcon
              variant="mission_job_analysis"
              modelsLabel={models?.label}
              modelsByTask={models?.byTask}
              className="size-7"
            />
            {isStreaming ? (
              <StatusBadge tone="info" pulse>
                En cours
              </StatusBadge>
            ) : hasPersisted ? (
              canAnalyze ? (
                relaunch
              ) : (
                <Tooltip>
                  <TooltipTrigger
                    render={<span className="inline-flex" tabIndex={0} />}
                  >
                    {relaunch}
                  </TooltipTrigger>
                  <TooltipContent side="bottom">
                    Une analyse est déjà en cours
                  </TooltipContent>
                </Tooltip>
              )
            ) : null}
          </>
        }
      />
      <PanelBody padded={showContent}>
        {!showContent ? (
          <PanelEmpty
            icon={Sparkles}
            title={
              phase === "running"
                ? "Analyse en cours."
                : phase === "failed"
                  ? "L’analyse n’a pas abouti."
                  : "Fiche pas encore analysée."
            }
            description={
              !hasDescription
                ? "Ajoutez du texte à la fiche de poste pour lancer une analyse."
                : phase === "running"
                  ? "La synthèse apparaîtra ici dès que l’IA aura lu la fiche."
                  : "L’IA en tire le niveau attendu, les points clés et leur barème."
            }
            action={
              phase === "running" ? (
                <StatusBadge tone="info" pulse>
                  En cours
                </StatusBadge>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  onClick={analyze}
                  disabled={!canAnalyze || !hasDescription}
                >
                  {phase === "failed"
                    ? "Relancer l’analyse"
                    : "Analyser la fiche"}
                </Button>
              )
            }
          />
        ) : (
          <div className="divide-y divide-border [&>:first-child_section]:pt-0 [&>:last-child_section]:pb-0">
            {/* Chaque section est enveloppée (Resolved) : les marges de bord se règlent sur l'enveloppe. */}
            {level?.summary?.trim() ? (
              <Resolved live={isStreaming}>
                <Section title="Niveau attendu">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {level.interpretedBand ? (
                      <StatusBadge
                        tone={
                          level.interpretedBand === "unclear"
                            ? "neutral"
                            : "info"
                        }
                      >
                        {EXPERTISE_BAND_LABEL[level.interpretedBand]}
                      </StatusBadge>
                    ) : null}
                    {level.hardOnLevel ? (
                      <StatusBadge tone="err">Non négociable</StatusBadge>
                    ) : null}
                    {level.minYearsHint != null ? (
                      <span className="font-mono text-xs tabular-nums text-muted-foreground">
                        {level.minYearsHint} an
                        {level.minYearsHint > 1 ? "s" : ""} min. selon la fiche
                      </span>
                    ) : null}
                  </div>
                  {level.statedLevel?.trim() ? (
                    <p className="text-sm font-medium text-foreground">
                      {level.statedLevel}
                    </p>
                  ) : null}
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                    {level.summary}
                  </p>
                  {(level.signalsFromPosting?.length ?? 0) > 0 ? (
                    <div className="mt-1 flex flex-col gap-1">
                      <p className="text-xs font-medium text-muted-foreground">
                        Signaux dans la fiche
                      </p>
                      <BulletList
                        items={level.signalsFromPosting ?? []}
                        live={isStreaming}
                      />
                    </div>
                  ) : null}
                  {(level.recruiterCalibrationQuestions?.length ?? 0) > 0 ? (
                    <div className="mt-1 flex flex-col gap-1">
                      <p className="text-xs font-medium text-muted-foreground">
                        Questions pour calibrer avec le client
                      </p>
                      <BulletList
                        items={level.recruiterCalibrationQuestions ?? []}
                        live={isStreaming}
                      />
                    </div>
                  ) : null}
                </Section>
              </Resolved>
            ) : isStreaming ? (
              <Resolved live={false}>
                <PendingSection title="Niveau attendu" kind="level" />
              </Resolved>
            ) : null}

            {analysis?.executiveSummary?.trim() ? (
              <Resolved live={isStreaming}>
                <Section title="Résumé">
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                    {analysis.executiveSummary}
                  </p>
                </Section>
              </Resolved>
            ) : isStreaming ? (
              <Resolved live={false}>
                <PendingSection title="Résumé" kind="lines" />
              </Resolved>
            ) : null}

            {analysis?.cvSearchKeywords &&
            analysis.cvSearchKeywords.length > 0 ? (
              <Resolved live={false}>
                <Section title="Mots-clés de matching">
                  <ul className="flex flex-wrap gap-1.5">
                    {analysis.cvSearchKeywords.map((kw, i) => (
                      <li
                        key={`${kw}-${i}`}
                        className={cn(
                          "rounded-md border border-border bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground",
                          isStreaming && RISE,
                        )}
                      >
                        {kw}
                      </li>
                    ))}
                  </ul>
                </Section>
              </Resolved>
            ) : isStreaming ? (
              <Resolved live={false}>
                <PendingSection title="Mots-clés de matching" kind="chips" />
              </Resolved>
            ) : null}

            {/* Le point à clarifier a sa place dès le départ (scène 02) et se résout en dernier. */}
            {analysis?.openQuestions && analysis.openQuestions.length > 0 ? (
              <Resolved live={false}>
                <Section title="À clarifier avec le client">
                  <BulletList
                    items={analysis.openQuestions}
                    marker="?"
                    live={isStreaming}
                  />
                </Section>
              </Resolved>
            ) : isStreaming ? (
              <Resolved live={false}>
                <PendingSection
                  title="À clarifier avec le client"
                  kind="questions"
                />
              </Resolved>
            ) : null}

            {analysis?.redFlags && analysis.redFlags.length > 0 ? (
              <Resolved live={false}>
                <Section title="Points de vigilance">
                  <BulletList
                    items={analysis.redFlags}
                    tone="destructive"
                    live={isStreaming}
                  />
                </Section>
              </Resolved>
            ) : null}
          </div>
        )}
      </PanelBody>
    </Panel>
  );
}
