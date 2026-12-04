'use client';

import { ListChecks, RotateCcw, Sparkles } from 'lucide-react';
import { Bar, Connector, Roll, Stage, type Act } from '@/components/landing/stage/kit';
import { AppWindow } from '@/components/landing/stage/app-window';
import { Panel, PanelHeader } from '@/components/app/panel';
import { StatusBadge, type StatusTone } from '@/components/app/status-badge';
import { Button } from '@/components/ui/button';
import {
  EXPERTISE_BAND_LABEL,
  REQUIREMENT_TIER_LABEL,
  REQUIREMENT_TIER_TONE,
  missionHeaderDescription,
  missionPageTitle,
} from '@/components/missions/mission-format';
import type { JobPostingRequirementTier } from '@/lib/schema';
import { fr } from '@/components/site/fr';

/**
 * Écran 2 (quick-261204-pej : fidèle à l'app). Composition « panneau sur le
 * produit » (gold `panel-annotation`) : la page mission de l'app
 * (`/positions/[id]`, onglet « Fiche et analyse ») épinglée en haut à gauche ;
 * la demande du client, un papier plus petit, devant, à cheval sur sa marge
 * droite. Mouvement : l'analyse de la fiche tourne (« En cours ») ; les points
 * clés arrivent dans le panneau « Points clés et barème », chacun avec son
 * palier (Bloquant, Indispensable, Important, Souhaitable : les tons de
 * `mission-format.ts`), et le passage de la demande d'où il sort se marque ;
 * une ligne, en encre neutre, relie le dernier passage à son palier. Puis la
 * « Synthèse » : niveau attendu (« Senior », « 8 ans min. selon la fiche ») et
 * « À clarifier avec le client ». Fin : l'en-tête dit le niveau, « Réanalyser
 * la fiche ». Compact : la page seule. Poster = l'analyse terminée.
 */
const MISSION = { title: 'Tech lead Java', company: 'Assureur IARD' };
const POINTS: ReadonlyArray<{ text: string; tier: JobPostingRequirementTier; sk: number }> = [
  { text: 'Java et Spring Boot', tier: 'hard_constraint', sk: 118 },
  { text: 'Encadrement', tier: 'must_have', sk: 96 },
  { text: 'Kafka, événementiel', tier: 'should_have', sk: 110 },
  { text: 'Culture assurance', tier: 'nice_to_have', sk: 104 },
];

type S = { points: number; tiers: number; link: boolean; level: boolean; clarify: boolean; done: boolean };
const initial: S = { points: 0, tiers: 0, link: false, level: false, clarify: false, done: false };
const poster: S = { points: POINTS.length, tiers: POINTS.length, link: true, level: true, clarify: true, done: true };

async function script(a: Act<S>): Promise<void> {
  await a.wait(800);
  a.mark('points');
  // Les deux premiers ensemble (le décalage de 60 ms est dans le CSS)
  a.put({ points: 2 });
  await a.wait(380);
  a.put({ tiers: 2 });
  await a.wait(560);
  a.put({ points: 3 });
  await a.wait(320);
  a.put({ tiers: 3 });
  await a.wait(420);
  // Le dernier point et sa ligne ensemble : le passage s'allume, la ligne en
  // part pendant que le point entre.
  a.mark('link');
  a.put({ points: 4, link: true });
  await a.wait(320);
  a.put({ tiers: 4 });
  await a.wait(600);
  a.mark('level');
  a.put({ level: true });
  await a.wait(600);
  a.mark('clarify');
  a.put({ clarify: true });
  await a.wait(600);
  a.mark('done');
  a.put({ done: true });
  await a.wait(2600);
}

/** Le palier d'un point : la pastille vide sort, puis la pastille de l'app se pose. */
function Tier({ on, tone, children }: { on: boolean; tone: StatusTone; children: string }): React.JSX.Element {
  return (
    <span className="esm-tier" data-on={on || undefined}>
      <Bar w={children.length * 6.2 + 26} h={24} r={12} tone={1} className="esm-tier__sk" />
      <span className="esm-tier__badge">
        <StatusBadge tone={tone}>{children}</StatusBadge>
      </span>
    </span>
  );
}

/** Un passage de la demande d'où sort un point clé. */
function Src({ on, target, children }: { on: boolean; target?: string; children: string }): React.JSX.Element {
  return (
    <span className="esm-mail__src" data-on={on || undefined} data-target={target}>
      {children}
    </span>
  );
}

/** Une section du panneau « Synthèse » (`Section` de `mission-synthesis-panel.tsx`). */
function Section({ title, children }: { title: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="flex flex-col gap-1.5 py-3">
      <span className="text-xs font-semibold text-foreground">{title}</span>
      {children}
    </div>
  );
}

export function MissionStage({ autoplay = false }: { autoplay?: boolean }): React.JSX.Element {
  return (
    <Stage<S>
      width={560}
      height={576}
      fluid
      initial={initial}
      poster={poster}
      script={script}
      play="once"
      autoplay={autoplay}
      theme="dark"
      className="eg-ss esm"
    >
      {(s, rect) => {
        const panel = rect('mail');
        const src = rect('src-4');
        const tier = rect('tier-4');
        // Compact : la demande est masquée, il n'y a pas de ligne.
        const wide = panel.width > 0;
        const running = !s.done;
        return (
          <>
            <AppWindow path="/positions/mission" params={{ id: 'mission' }} className="esm-win">
              <div className="eg-ss-body">
                <div className="esm-h1 font-display font-semibold tracking-[-0.03em] text-foreground">
                  {missionPageTitle(MISSION)}
                </div>
                <div className="mt-0.5 text-sm text-muted-foreground">
                  <Roll>
                    {missionHeaderDescription({ phase: s.done ? 'done' : 'running', band: 'senior', statedLevel: null })}
                  </Roll>
                </div>

                {/* Les onglets de la page mission (`TabsList variant="line"` dans un panneau). */}
                <Panel className="esm-tabs mt-3 flex-row gap-5 px-4">
                  <span className="relative inline-flex h-10 items-center text-sm font-medium text-foreground">
                    Fiche et analyse
                    <span className="absolute inset-x-0 bottom-0 h-0.5 bg-primary" aria-hidden />
                  </span>
                  <span className="inline-flex h-10 items-center gap-1.5 text-sm font-medium text-foreground/60">
                    Positionnements
                    <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs tabular-nums text-muted-foreground">0</span>
                  </span>
                </Panel>

                <Panel className="mt-3">
                  <PanelHeader
                    as="h3"
                    icon={ListChecks}
                    title="Points clés et barème"
                    count={s.points > 0 ? s.points : undefined}
                    className="esm-ph"
                    actions={
                      running ? (
                        <StatusBadge tone="info" pulse>
                          En cours
                        </StatusBadge>
                      ) : undefined
                    }
                  />
                  <div className="divide-y divide-border">
                    {POINTS.map((p, i) => (
                      <div
                        key={p.text}
                        className="esm-point flex items-center gap-2 px-4"
                        data-ready={s.points > i || undefined}
                        style={{ ['--d' as string]: `${i === 1 ? 60 : 0}ms` }}
                      >
                        <span className="esx-slot min-w-0 flex-1">
                          <Bar w={p.sk} h={8} r={4} tone={2} className="esx-sk" />
                          <span className="esm-point__text text-sm font-medium text-foreground">{p.text}</span>
                        </span>
                        <span className="font-mono text-xs tabular-nums text-muted-foreground">#{i + 1}</span>
                        <span data-target={`tier-${i + 1}`}>
                          <Tier on={s.tiers > i} tone={REQUIREMENT_TIER_TONE[p.tier]}>
                            {REQUIREMENT_TIER_LABEL[p.tier]}
                          </Tier>
                        </span>
                      </div>
                    ))}
                  </div>
                </Panel>

                <Panel className="mt-3">
                  <PanelHeader
                    as="h3"
                    icon={Sparkles}
                    title="Synthèse"
                    className="esm-ph"
                    actions={
                      running ? (
                        <StatusBadge tone="info" pulse>
                          En cours
                        </StatusBadge>
                      ) : (
                        <Button variant="outline" size="sm" nativeButton={false} render={<span />} className="esm-relaunch pointer-events-none">
                          <RotateCcw data-icon="inline-start" />
                          Réanalyser la fiche
                        </Button>
                      )
                    }
                  />
                  <div className="divide-y divide-border px-4">
                    <Section title="Niveau attendu">
                      <span className="esm-resolve" data-ready={s.level || undefined}>
                        <span className="esm-resolve__sk flex items-center gap-1.5" aria-hidden>
                          <Bar w={64} h={20} r={10} tone={1} />
                          <Bar w={120} h={10} r={5} tone={2} />
                        </span>
                        <span className="esm-resolve__on flex items-center gap-1.5">
                          <StatusBadge tone="info">{EXPERTISE_BAND_LABEL.senior}</StatusBadge>
                          <span className="font-mono text-xs tabular-nums text-muted-foreground">{fr('8 ans min. selon la fiche')}</span>
                        </span>
                      </span>
                    </Section>
                    <Section title="À clarifier avec le client">
                      <span className="flex gap-2 text-sm text-foreground">
                        <span className="w-3 shrink-0 font-mono text-xs leading-5 text-muted-foreground" aria-hidden>
                          ?
                        </span>
                        <span className="esm-resolve min-w-0" data-ready={s.clarify || undefined}>
                          <span className="esm-resolve__sk flex items-center" aria-hidden>
                            <Bar w={150} h={10} r={5} tone={2} />
                          </span>
                          <span className="esm-resolve__on min-w-0">{fr('Télétravail : non précisé')}</span>
                        </span>
                      </span>
                    </Section>
                  </div>
                </Panel>
              </div>
            </AppWindow>
            {/* La demande du client : du papier, devant, sur la marge droite. */}
            <section className="esm-mail" data-target="mail" aria-hidden>
              <p className="esm-mail__kind">Demande du client</p>
              <p className="esm-mail__subject">{fr('Objet : Tech lead Java H/F, démarrage le 6 janvier')}</p>
              <p className="esm-mail__body">
                <Src on={s.points > 0}>Java et Spring Boot exigés</Src>
                {', pour '}
                <Src on={s.points > 1}>encadrer une équipe</Src>
                {' de 5. '}
                <Src on={s.points > 2}>Kafka apprécié</Src>
                {fr(' ; ')}
                <Src on={s.points > 3} target="src-4">
                  culture assurance
                </Src>
                {' en plus.'}
              </p>
            </section>
            {wide && tier.width > 0 && (
              <Connector
                show={s.link}
                from={{ x: src.x + src.width / 2, y: panel.y + panel.height + 6 }}
                to={{ x: tier.x + tier.width + 12, y: tier.y + tier.height / 2 }}
                route="v"
                className="esm-link"
              />
            )}
          </>
        );
      }}
    </Stage>
  );
}
