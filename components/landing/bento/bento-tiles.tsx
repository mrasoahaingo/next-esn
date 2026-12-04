'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { FileText, Mail } from 'lucide-react';
import { Badge, Bar, Check, Connector, Count, Roll, Stage, type Act } from '@/components/landing/stage/kit';
import { GlowingEffect } from '@/components/ui/glowing-effect';
import { fr } from '@/components/site/fr';

/**
 * Les cinq tuiles du bento (voir landing-bento.tsx et REHEARSAL.md). Chaque
 * image est sa propre Stage, fluide (kit Esneo : la largeur de sa fente, une
 * hauteur fixe en CSS, 1:1, jamais réduite avec la grille, CLS 0) ; la
 * composition étroite vient d'une requête de conteneur (bento.css). La copie
 * est du texte de page, hors de la scène.
 * Faits : paliers des points clés (lib/schema.ts, jobPostingRequirementTierSchema :
 * indispensable / attendu / souhaité), statut fort / partiel / manquant
 * (relevance), confiance faible / moyenne / élevée (matchScoreConfidence),
 * quatre niveaux (seniority bands : junior, confirmé, senior, expert ou lead),
 * couleurs et logo du gabarit (templateConfigSchema), deux e-mails (client et
 * personne positionnée), suivi par étape (extraction, analyse, rédaction).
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

/* ─── 1. Score : les points clés pèsent, le score roule ───────────────── */
const POINTS: ReadonlyArray<{ name: string; tier: string; status: 'strong' | 'partial' | 'missing' }> = [
  { name: 'Spark et Scala', tier: 'Indispensable', status: 'strong' },
  { name: 'Airflow', tier: 'Attendu', status: 'partial' },
  { name: 'Anglais courant', tier: 'Souhaité', status: 'missing' },
];
const SCORE = 77;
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
  return (
    <Tile area="score" lead="Un score qui dit pourquoi." picture={
      <div className="eg-tile__pic" aria-hidden>
        <Stage<ScoreS> width={640} height={224} fluid initial={scoreInitial} poster={scorePoster} script={scoreScript} play="once" theme="dark" className="eg-ss bt">
          {(s) => (
            <div className="bt-score">
              <div className="bt-score__list">
                <p className="bt-score__title">Points clés de la mission</p>
                {POINTS.map((p, i) => (
                  <div key={p.name} className="bt-kp" data-on={s.lit > i || undefined} data-status={p.status}>
                    <span className="bt-kp__name">{p.name}</span>
                    <span className="bt-kp__tier">{p.tier}</span>
                    <span className="bt-kp__mark" />
                  </div>
                ))}
                {/* Une quatrième ligne, du remplissage : la scène la fond à son pied. */}
                <div className="bt-kp bt-kp--filler" aria-hidden>
                  <Bar w={104} h={8} r={4} tone={2} />
                  <Bar w={56} h={7} r={3.5} tone={1} />
                  <span className="bt-kp__mark" />
                </div>
              </div>
              <div className="bt-score__num">
                <span className="bt-score__value" data-known={s.scored || undefined}>
                  <span className="bt-score__pending">–</span>
                  <span className="bt-score__count">
                    <Count value={s.scored ? SCORE : 0} duration={900} format={(n) => String(Math.round(n))} />
                  </span>
                  <span className="bt-score__unit">/100</span>
                </span>
                <span className="bt-score__conf" data-on={s.conf || undefined}>
                  <Badge tone="warning" dot>
                    Confiance moyenne
                  </Badge>
                </span>
              </div>
            </div>
          )}
        </Stage>
      </div>
    }>
      Chaque point clé pèse selon son palier, et renvoie au CV.
    </Tile>
  );
}

/* ─── 2. Statistique : quatre niveaux ─────────────────────────────────── */
export function LevelsTile(): React.JSX.Element {
  const [ref, seen] = useInView(LEAD + STEP);
  return (
    <article className="eg-tile eg-tile--levels">
      <GlowingEffect spread={34} proximity={56} inactiveZone={0.5} borderWidth={2} movementDuration={1.4} />
      <div ref={ref} className="eg-stat">
        <span className="eg-stat__lead">Le niveau attendu, sur</span>
        <span className="eg-stat__number">
          <Count value={seen ? 4 : 0} duration={1100} format={(n) => String(Math.round(n))} />
          <span className="eg-stat__unit">niveaux</span>
        </span>
        <span className="eg-stat__label">{fr('junior, confirmé, senior, expert ou lead : lu dans la fiche, puis dans le CV.')}</span>
      </div>
    </article>
  );
}

/* ─── 3. Charte : la couleur choisie, le bandeau la prend ─────────────── */
const SWATCHES = 4;
type BrandS = { pick: number; logo: boolean };
const brandInitial: BrandS = { pick: 0, logo: false };
const brandPoster: BrandS = { pick: 2, logo: true };
async function brandScript(a: Act<BrandS>): Promise<void> {
  await a.wait(LEAD + 2 * STEP);
  a.mark('pick');
  a.put({ pick: 2 });
  await a.wait(700);
  a.mark('logo');
  a.put({ logo: true });
  await a.wait(2600);
}

export function BrandTile(): React.JSX.Element {
  return (
    <Tile area="brand" lead="À votre charte." picture={
      <div className="eg-tile__pic" aria-hidden>
        <Stage<BrandS> width={340} height={200} fluid initial={brandInitial} poster={brandPoster} script={brandScript} play="once" theme="dark" className="eg-ss bt">
          {(s) => (
            <div className="bt-brand">
              <div className="bt-swatches">
                <span className="bt-swatches__label">Couleur</span>
                <span className="bt-swatches__row" style={{ ['--pick' as string]: s.pick }}>
                  {Array.from({ length: SWATCHES }, (_, i) => (
                    <i key={i} className="bt-swatch" style={{ ['--i' as string]: i + 1 }} />
                  ))}
                  <span className="bt-swatches__ring" />
                </span>
              </div>
              <div className="bt-sheet" style={{ ['--brand' as string]: `var(--bt-swatch-${s.pick + 1})` }}>
                <div className="bt-sheet__band">
                  <span className="bt-sheet__logo" data-on={s.logo || undefined}>
                    <Bar w={44} h={12} r={3} tone={1} />
                  </span>
                  <span className="bt-sheet__doc">Dossier de compétences</span>
                </div>
                <div className="bt-sheet__body">
                  <Bar w={132} h={10} r={5} tone={3} />
                  <Bar w={88} h={8} r={4} tone={2} />
                  <span className="bt-sheet__gap" />
                  <Bar w={64} h={8} r={4} tone={2} />
                  <Bar w={156} h={8} r={4} tone={2} />
                  <Bar w={120} h={8} r={4} tone={2} />
                </div>
              </div>
            </div>
          )}
        </Stage>
      </div>
    }>
      Couleurs et logo de votre organisation sur chaque dossier.
    </Tile>
  );
}

/* ─── 4. Deux e-mails : le dossier part en deux brouillons ────────────── */
type MailsS = { link: boolean; draft: boolean };
const mailsInitial: MailsS = { link: false, draft: false };
const mailsPoster: MailsS = { link: true, draft: true };
async function mailsScript(a: Act<MailsS>): Promise<void> {
  await a.wait(LEAD + 3 * STEP);
  a.mark('link');
  a.put({ link: true });
  await a.wait(1100);
  a.mark('draft');
  a.put({ draft: true });
  await a.wait(2600);
}
const MAILS: ReadonlyArray<{ id: string; to: string }> = [
  { id: 'client', to: 'Client' },
  { id: 'person', to: 'Consultante' },
];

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
                <div className="bt-doc" data-target="doc">
                  <FileText size={16} strokeWidth={2} aria-hidden />
                  <span className="bt-doc__name">CV adapté</span>
                  <Bar w={52} h={7} r={3.5} tone={2} />
                </div>
                <div className="bt-mails__col">
                  {MAILS.map((m) => (
                    <div key={m.id} className="bt-mail" data-target={m.id}>
                      <Mail size={14} strokeWidth={2} aria-hidden />
                      <span className="bt-mail__to">{m.to}</span>
                      <span className="bt-mail__state" data-on={s.draft || undefined}>
                        <Badge tone="neutral" dot>
                          Brouillon
                        </Badge>
                      </span>
                    </div>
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
      Un pour le client, un pour la personne positionnée. Vous relisez, puis vous envoyez.
    </Tile>
  );
}

/* ─── 5. Suivi : l'étape en cours, en direct ──────────────────────────── */
const STAGES = ['Extraction', 'Analyse', 'Rédaction'] as const;
type TrackS = { done: number; ready: boolean };
const trackInitial: TrackS = { done: 1, ready: false };
const trackPoster: TrackS = { done: STAGES.length, ready: true };
async function trackScript(a: Act<TrackS>): Promise<void> {
  await a.wait(LEAD + 4 * STEP + 500);
  a.mark('analyse');
  a.put({ done: 2 });
  await a.wait(1300);
  a.mark('redaction');
  a.put({ done: 3 });
  await a.wait(450);
  a.put({ ready: true });
  await a.wait(2600);
}

export function TrackTile(): React.JSX.Element {
  return (
    <Tile area="track" lead="Chaque traitement dit où il en est." picture={
      <div className="eg-tile__pic" aria-hidden>
        <Stage<TrackS> width={340} height={200} fluid initial={trackInitial} poster={trackPoster} script={trackScript} play="once" theme="dark" className="eg-ss bt">
          {(s) => (
            <div className="bt-track">
              <div className="bt-track__head">
                <span className="bt-track__who">Inès Moreau</span>
                <Badge tone={s.ready ? 'success' : 'accent'} dot>
                  <Roll>{s.ready ? 'Prêt à relire' : 'En cours'}</Roll>
                </Badge>
              </div>
              {STAGES.map((name, i) => {
                const done = s.done > i;
                const now = !done && s.done === i;
                return (
                  <div key={name} className="bt-step" data-done={done || undefined} data-now={now || undefined}>
                    <Check on={done} pending={now} size={16} />
                    <span className="bt-step__name">{name}</span>
                    <span className="bt-step__meta">
                      <Roll>{done ? 'Terminée' : now ? 'En cours' : 'À venir'}</Roll>
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Stage>
      </div>
    }>
      Extraction, analyse, rédaction : l’étape en cours, en direct.
    </Tile>
  );
}
