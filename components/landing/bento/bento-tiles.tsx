'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Gauge, ListChecks, Mail, SlidersHorizontal } from 'lucide-react';
import { Bar, Connector, Count, Roll, Stage, type Act } from '@/components/landing/stage/kit';
import { GlowingEffect } from '@/components/ui/glowing-effect';
import { fr } from '@/components/site/fr';
import { InitialsAvatar } from '@/components/app/initials-avatar';
import { Panel, PanelBody, PanelHeader } from '@/components/app/panel';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { DEFAULT_MATCHING_WEIGHTS } from '@/lib/config/matching-weights';
import { StatusBadge } from '@/components/app/status-badge';
import { StepDot, STEP_DOT_WORD } from '@/components/app/step-dot';
import { cvStatus, cvTrack, positioningStatus } from '@/components/cvs/cv-status';
import { EXPERTISE_BAND_LABEL, REQUIREMENT_TIER_LABEL, REQUIREMENT_TIER_TONE } from '@/components/missions/mission-format';
import { ScoreGauge } from '@/app/(app)/review/[id]/positioning/[positioningId]/components/ScoreGauge';
import { confidenceBadge, skillRelevanceBadge } from '@/app/(app)/review/[id]/positioning/[positioningId]/components/relevance-badge';
import type { JobPostingRequirementTier } from '@/lib/schema';

/**
 * Les cinq tuiles du bento (voir landing-bento.tsx et REHEARSAL.md). Chaque
 * image est sa propre Stage, fluide (kit Esneo : la largeur de sa fente, une
 * hauteur fixe en CSS, 1:1, jamais réduite avec la grille, CLS 0) ; la
 * composition étroite vient d'une requête de conteneur (bento.css). La copie
 * est du texte de page, hors de la scène.
 * Pièces de l'app, pas leur recopie (quick-261204-pej) : Panel, PanelHeader,
 * StatusBadge, ScoreGauge, StepDot, InitialsAvatar, et les libellés de leurs
 * sources (mission-format.ts, relevance-badge.ts, cv-status.ts). Faits :
 * paliers Indispensable / Important / Souhaitable, compétences Fort / Partiel /
 * Manquant, fiabilité du score, quatre niveaux (Junior, Confirmé, Senior,
 * Expert / lead), deux e-mails (E-mail client, E-mail candidat), piste d'un CV
 * (Extraction → Relecture → Prêt), pondération du matching par récence
 * (réglages d'organisation ; remplace la tuile Charte le 2026-12-04, une ESN
 * ne règle pas les couleurs du dossier).
 * Profil fictif propre à la grille : Inès Moreau, data engineer, 77/100.
 */
const LEAD = 450;
const STEP = 100;

/** Vu une fois à 40 % : la statistique roule alors, comme les scènes. */
function useInView(delay: number): readonly [React.RefObject<HTMLDivElement | null>, boolean] {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let t = 0;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      t = window.setTimeout(() => setSeen(true), 0);
      return () => window.clearTimeout(t);
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        t = window.setTimeout(() => setSeen(true), delay);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(t);
    };
  }, [delay]);
  return [ref, seen] as const;
}

function Tile({
  area,
  lead,
  children,
  picture,
}: {
  area: string;
  lead: string;
  children: string;
  picture: ReactNode;
}): React.JSX.Element {
  return (
    <article className={`eg-tile eg-tile--${area}`}>
      {/* r28 : lueur suiveuse sur le bord (Aceternity), teinte de la tuile (bento.css --glow). */}
      <GlowingEffect spread={34} proximity={56} inactiveZone={0.5} borderWidth={2} movementDuration={1.4} />
      <p className="eg-tile__copy">
        <b>{fr(lead)}</b> {fr(children)}
      </p>
      {picture}
    </article>
  );
}

/* ─── 1. Score : les points clés pèsent, le score tombe ──────────────── */
/* Les deux panneaux de l'app, côte à côte : « Points clés et barème » (fiche
 * de mission, components/mission-job-analysis.tsx : palier en StatusBadge,
 * mission-format.ts) et « Score » (positionnement, AnalysisView : ScoreGauge
 * puis la pastille de fiabilité, relevance-badge.ts). La pastille Fort /
 * Partiel / Manquant est celle des compétences de l'analyse (SkillPoint). */
const POINTS: ReadonlyArray<{ name: string; tier: JobPostingRequirementTier; relevance: 'strong' | 'partial' | 'missing' }> = [
  { name: 'Spark et Scala', tier: 'must_have', relevance: 'strong' },
  { name: 'Airflow', tier: 'should_have', relevance: 'partial' },
  { name: 'Anglais courant', tier: 'nice_to_have', relevance: 'missing' },
];
const SCORE = 77;
const CONFIDENCE = 'medium' as const;
type ScoreS = { lit: number; scored: boolean; conf: boolean };
const scoreInitial: ScoreS = { lit: 0, scored: false, conf: false };
const scorePoster: ScoreS = { lit: POINTS.length, scored: true, conf: true };
async function scoreScript(a: Act<ScoreS>): Promise<void> {
  await a.wait(LEAD);
  a.mark('points');
  for (let i = 1; i <= POINTS.length; i++) {
    a.put({ lit: i });
    await a.wait(520);
  }
  await a.wait(260);
  a.mark('score');
  a.put({ scored: true });
  await a.wait(900);
  a.put({ conf: true });
  await a.wait(2400);
}

export function ScoreTile(): React.JSX.Element {
  const confidence = confidenceBadge(CONFIDENCE);
  return (
    <Tile area="score" lead="Un score qui dit pourquoi." picture={
      <div className="eg-tile__pic" aria-hidden>
        <Stage<ScoreS> width={640} height={224} fluid initial={scoreInitial} poster={scorePoster} script={scoreScript} play="once" theme="dark" className="eg-ss bt">
          {(s) => (
            <div className="bt-score">
              <Panel className="bt-panel bt-score__points">
                <PanelHeader icon={ListChecks} title="Points clés et barème" count={POINTS.length} as="h3" />
                <ul className="bt-kps">
                  {POINTS.map((p, i) => {
                    const badge = skillRelevanceBadge(p.relevance);
                    return (
                      <li key={p.name} className="bt-kp" data-on={s.lit > i || undefined}>
                        <span className="bt-kp__name">{p.name}</span>
                        <StatusBadge tone={REQUIREMENT_TIER_TONE[p.tier]}>{REQUIREMENT_TIER_LABEL[p.tier]}</StatusBadge>
                        <span className="bt-kp__rel">
                          {badge ? <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge> : null}
                        </span>
                      </li>
                    );
                  })}
                  {/* Une quatrième ligne, du remplissage : la scène la fond à son pied. */}
                  <li className="bt-kp bt-kp--filler" aria-hidden>
                    <Bar w={104} h={8} r={4} tone={2} />
                    <Bar w={64} h={8} r={4} tone={1} />
                  </li>
                </ul>
              </Panel>
              <Panel className="bt-panel bt-score__score">
                <PanelHeader icon={Gauge} title="Score" as="h3" className="bt-score__head" />
                <div className="bt-score__body" data-known={s.scored || undefined}>
                  <ScoreGauge score={s.scored ? SCORE : null} confidence={s.conf ? CONFIDENCE : null} className="bt-gauge" />
                  <span className="bt-score__conf" data-on={s.conf || undefined}>
                    <StatusBadge tone={confidence.tone}>{confidence.label}</StatusBadge>
                  </span>
                </div>
              </Panel>
            </div>
          )}
        </Stage>
      </div>
    }>
      Chaque point clé de la fiche pèse selon son palier, et chaque compétence renvoie au CV.
    </Tile>
  );
}

/* ─── 2. Statistique : quatre niveaux ─────────────────────────────────── */
const LEVELS = (['junior', 'confirmed', 'senior', 'expert_lead'] as const).map((b) => EXPERTISE_BAND_LABEL[b]);

export function LevelsTile(): React.JSX.Element {
  const [ref, seen] = useInView(LEAD + STEP);
  return (
    <article className="eg-tile eg-tile--levels">
      <GlowingEffect spread={34} proximity={56} inactiveZone={0.5} borderWidth={2} movementDuration={1.4} />
      <div ref={ref} className="eg-stat">
        <span className="eg-stat__lead">Le niveau attendu, sur</span>
        <span className="eg-stat__number">
          <Count value={seen ? LEVELS.length : 0} duration={1100} format={(n) => String(Math.round(n))} />
          <span className="eg-stat__unit">niveaux</span>
        </span>
        <span className="eg-stat__label">{fr(`${LEVELS.join(', ')} : lu dans la fiche, puis comparé au CV.`)}</span>
      </div>
    </article>
  );
}

/* ─── 3. Pondération du matching : le récent pèse plus ─────────────────── */
/* Le panneau « Pondération du matching » des réglages d'organisation
 * (app/(app)/settings/organization/page.tsx) : la bascule « Pondération par récence
 * des expériences », puis, une fois activée, les deux champs du mode
 * exponentiel avec les valeurs par défaut (lib/config/matching-weights.ts). */
type WeightsS = { on: boolean };
const weightsInitial: WeightsS = { on: false };
const weightsPoster: WeightsS = { on: true };
async function weightsScript(a: Act<WeightsS>): Promise<void> {
  await a.wait(LEAD + 2 * STEP);
  a.mark('on');
  a.put({ on: true });
  await a.wait(2600);
}
/** « 0,74 » : la virgule décimale des champs de l'app en français. */
const decimal = (n: number): string => String(n).replace('.', ',');

export function WeightsTile(): React.JSX.Element {
  return (
    <Tile area="weights" lead="Le récent pèse plus." picture={
      <div className="eg-tile__pic" aria-hidden>
        <Stage<WeightsS> width={340} height={200} fluid initial={weightsInitial} poster={weightsPoster} script={weightsScript} play="once" theme="dark" className="eg-ss bt">
          {(s) => (
            <div className="bt-weights" inert>
              <Panel className="bt-panel">
                <PanelHeader icon={SlidersHorizontal} title="Pondération du matching" as="h3" />
                <PanelBody className="bt-weights__body flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-4 rounded-lg bg-panel-soft px-3 py-2">
                    <span className="text-sm font-medium text-foreground">Pondération par récence des expériences</span>
                    <Switch checked={s.on} tabIndex={-1} />
                  </div>
                  <div className="bt-weights__fields grid grid-cols-2 gap-3" data-on={s.on || undefined}>
                    <label className="flex flex-col justify-end gap-1.5">
                      <span className="text-xs text-muted-foreground">Facteur par rang (0,1–0,99)</span>
                      <Input readOnly tabIndex={-1} value={decimal(DEFAULT_MATCHING_WEIGHTS.recencyDecayPerRank)} className="h-9 text-sm" />
                    </label>
                    <label className="flex flex-col justify-end gap-1.5">
                      <span className="text-xs text-muted-foreground">Plancher (0–1)</span>
                      <Input readOnly tabIndex={-1} value={decimal(DEFAULT_MATCHING_WEIGHTS.recencyWeightFloor)} className="h-9 text-sm" />
                    </label>
                  </div>
                </PanelBody>
              </Panel>
            </div>
          )}
        </Stage>
      </div>
    }>
      {fr('Un réglage de l’organisation : les expériences récentes comptent plus dans le score.')}
    </Tile>
  );
}

/* ─── 4. Deux e-mails : l'analyse donne deux brouillons ────────────────── */
/* L'étape « E-mails » du positionnement (PositioningStepper, étape 2, après
 * « Analyse du matching ») : deux panneaux, « E-mail client » et « E-mail
 * candidat » (EmailsGenerationStep), la pastille « En cours » pendant la
 * rédaction. Rien n'est envoyé : l'app rédige, on retouche dans l'éditeur. */
type MailsS = { link: boolean; busy: boolean };
const mailsInitial: MailsS = { link: false, busy: false };
const mailsPoster: MailsS = { link: true, busy: false };
async function mailsScript(a: Act<MailsS>): Promise<void> {
  await a.wait(LEAD + 3 * STEP);
  a.mark('link');
  a.put({ link: true, busy: true });
  await a.wait(2200);
  a.mark('drafted');
  a.put({ busy: false });
  await a.wait(2600);
}
const MAILS: ReadonlyArray<{ id: string; title: string; description?: string }> = [
  { id: 'client', title: 'E-mail client' },
  { id: 'person', title: 'E-mail candidat', description: 'Proposition de la mission au candidat.' },
];
const ANALYZED = positioningStatus('analyzed');

export function MailsTile(): React.JSX.Element {
  return (
    <Tile area="mails" lead="Deux e-mails, rien d’envoyé." picture={
      <div className="eg-tile__pic" aria-hidden>
        <Stage<MailsS> width={340} height={200} fluid initial={mailsInitial} poster={mailsPoster} script={mailsScript} play="once" theme="dark" className="eg-ss bt">
          {(s, rect) => {
            const doc = rect('doc');
            const from = { x: doc.x + doc.width, y: doc.y + doc.height / 2 };
            return (
              <div className="bt-mails">
                <div className="bt-doc glass-card" data-target="doc">
                  <span className="bt-doc__name">
                    <Gauge className="size-4 text-muted-foreground" aria-hidden />
                    Analyse
                  </span>
                  <StatusBadge tone={ANALYZED.tone}>{ANALYZED.label}</StatusBadge>
                </div>
                <div className="bt-mails__col">
                  {MAILS.map((m) => (
                    <Panel key={m.id} className="bt-panel bt-mail" data-target={m.id}>
                      <PanelHeader
                        icon={Mail}
                        title={
                          <span className="bt-mail__title">
                            {m.title}
                            <span className="bt-mail__state" data-on={s.busy || undefined}>
                              <StatusBadge tone="info" pulse>
                                En cours
                              </StatusBadge>
                            </span>
                          </span>
                        }
                        description={m.description}
                        as="h3"
                      />
                    </Panel>
                  ))}
                </div>
                {MAILS.map((m) => {
                  const r = rect(m.id);
                  if (!r.width || !doc.width) return null;
                  return <Connector key={m.id} from={from} to={{ x: r.x, y: r.y + r.height / 2 }} route="step" show={s.link} arrow />;
                })}
              </div>
            );
          }}
        </Stage>
      </div>
    }>
      Un pour le client, un pour le candidat, rédigés depuis l’analyse. Vous les retouchez, puis vous les envoyez.
    </Tile>
  );
}

/* ─── 5. Suivi : la piste d'un CV, en direct ──────────────────────────── */
/* La piste d'état des CV (components/cvs/cv-step-track.tsx, cvTrack de
 * cv-status.ts) : Extraction → Relecture → Prêt, un StepDot par étape et son
 * mot (STEP_DOT_WORD) ; en tête, la pastille du statut du CV (CV_STATUS). */
const TRACK_STATUSES = ['extracting', 'reviewing', 'ready'] as const;
type TrackS = { at: number };
const trackInitial: TrackS = { at: 0 };
const trackPoster: TrackS = { at: TRACK_STATUSES.length - 1 };
async function trackScript(a: Act<TrackS>): Promise<void> {
  await a.wait(LEAD + 4 * STEP + 500);
  a.mark('review');
  a.put({ at: 1 });
  await a.wait(1600);
  a.mark('ready');
  a.put({ at: 2 });
  await a.wait(2600);
}
const TRACK_NAME = 'Inès Moreau';

export function TrackTile(): React.JSX.Element {
  return (
    <Tile area="track" lead="Chaque CV dit où il en est." picture={
      <div className="eg-tile__pic" aria-hidden>
        <Stage<TrackS> width={340} height={200} fluid initial={trackInitial} poster={trackPoster} script={trackScript} play="once" theme="dark" className="eg-ss bt">
          {(s) => {
            const status = TRACK_STATUSES[s.at];
            const meta = cvStatus(status);
            const track = cvTrack(status);
            return (
              <div className="bt-track">
                <div className="bt-track__head">
                  <InitialsAvatar name={TRACK_NAME} size="sm" />
                  <span className="bt-track__who">
                    <span className="bt-track__name">{TRACK_NAME}</span>
                    <span className="bt-track__hint">
                      <Roll>{track.hint ?? 'Data engineer'}</Roll>
                    </span>
                  </span>
                  <StatusBadge tone={meta.tone} pulse={meta.pulse}>
                    <Roll>{meta.label}</Roll>
                  </StatusBadge>
                </div>
                {track.steps.map((step) => (
                  <div key={step.key} className="bt-step" data-state={step.state}>
                    <StepDot state={step.state} />
                    <span className="bt-step__name">{step.label}</span>
                    <span className="bt-step__meta">
                      <Roll>{STEP_DOT_WORD[step.state]}</Roll>
                    </span>
                  </div>
                ))}
              </div>
            );
          }}
        </Stage>
      </div>
    }>
      {'Extraction, relecture, prêt : l’étape de chaque CV, en direct.'}
    </Tile>
  );
}
