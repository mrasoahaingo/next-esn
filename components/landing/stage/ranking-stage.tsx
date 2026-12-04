'use client';

import { Users } from 'lucide-react';
import { Bar, Stage, type Act } from '@/components/landing/stage/kit';
import { AppWindow } from '@/components/landing/stage/app-window';
import { Panel, PanelHeader } from '@/components/app/panel';
import { StatusBadge } from '@/components/app/status-badge';
import { InitialsAvatar } from '@/components/app/initials-avatar';
import { ScoreValue } from '@/components/app/score-value';
import { positioningStatus } from '@/components/cvs/cv-status';

/**
 * Écran 3 (quick-261204-pej : fidèle à l'app). Composition « gros plan » (gold
 * `close-up`) : la page mission, onglet « Positionnements », agrandie, à la
 * gouttière en haut et à gauche, coupée par la scène à droite (sa marge vide)
 * et au pied (une quatrième ligne, du remplissage, tranchée). Le sujet est la
 * table « CVs sur cette mission » (`mission-positionings-table.tsx`) : Candidat
 * (avatar à initiales, nom, titre), Score (`ScoreValue` : « — » puis le chiffre
 * qui roule, « fiabilité élevée » dessous), Statut (`StatusBadge` « Analyse en
 * cours » puis « Analysé »), Ajouté. Mouvement (golds « reorder » et
 * « table-edit ») : les analyses se terminent une à une ; une fois tous les
 * scores connus, la table se trie par score comme dans l'app, une ligne à la
 * fois, comme un glisser : Camille monte d'abord, puis Yanis passe Hugo. Un
 * score ne recule jamais ; poster = le classement final.
 */
const PROFILES: ReadonlyArray<{ id: string; name: string; title: string; score: number; confidence: 'high' | 'medium'; added: string }> = [
  { id: 'hugo', name: 'Hugo Bernard', title: 'Développeur Java senior', score: 69, confidence: 'medium', added: 'il y a 3 h' },
  { id: 'camille', name: 'Camille Durand', title: 'Tech lead Java', score: 84, confidence: 'high', added: 'il y a 2 h' },
  { id: 'yanis', name: 'Yanis Belkacem', title: 'Architecte Java', score: 77, confidence: 'high', added: 'il y a 2 h' },
];
const ARRIVAL = ['hugo', 'camille', 'yanis'];
const CAMILLE_UP = ['camille', 'hugo', 'yanis'];
const RANKED = ['camille', 'yanis', 'hugo'];
const ANALYZING = positioningStatus('analyzing');
const ANALYZED = positioningStatus('analyzed');

type S = { scored: number; order: string[]; lifted: string | null; room: string | null };
const initial: S = { scored: 0, order: ARRIVAL, lifted: null, room: null };
const poster: S = { scored: PROFILES.length, order: RANKED, lifted: null, room: null };

async function script(a: Act<S>): Promise<void> {
  await a.wait(700);
  a.mark('score');
  for (let i = 1; i <= PROFILES.length; i++) {
    a.put({ scored: i });
    await a.wait(700);
  }
  await a.wait(300);
  a.mark('rank');
  // Camille se soulève, monte en tête ; Hugo lui fait place
  a.put({ lifted: 'camille' });
  await a.wait(240);
  a.put({ order: CAMILLE_UP, room: 'hugo' });
  await a.wait(720);
  a.put({ lifted: null, room: null });
  await a.wait(320);
  // Yanis passe Hugo
  a.put({ lifted: 'yanis' });
  await a.wait(240);
  a.put({ order: RANKED, room: 'hugo' });
  await a.wait(720);
  a.put({ lifted: null, room: null });
  await a.wait(2800);
}

export function RankingStage({ autoplay = false }: { autoplay?: boolean }): React.JSX.Element {
  return (
    <Stage<S>
      width={720}
      height={440}
      fluid
      initial={initial}
      poster={poster}
      script={script}
      play="once"
      autoplay={autoplay}
      theme="dark"
      className="eg-ss esr"
    >
      {(s) => (
        <div className="esr-zoom">
          <AppWindow path="/positions/mission" params={{ id: 'mission' }}>
            <div className="eg-ss-body">
              <Panel>
                <PanelHeader as="h3" icon={Users} title="CVs sur cette mission" count={PROFILES.length} className="esr-ph" />
                <div className="esr-cols esr-thead h-9 items-center border-b border-border text-xs text-muted-foreground">
                  <span className="pl-4">Candidat</span>
                  <span>Score</span>
                  <span className="esr-wide">Statut</span>
                  <span className="esr-wide">Ajouté</span>
                </div>
                <div className="esr-list">
                  {PROFILES.map((p, i) => {
                    const known = s.scored > i;
                    const slot = s.order.indexOf(p.id);
                    const status = known ? ANALYZED : ANALYZING;
                    return (
                      <div
                        key={p.id}
                        className="esr-slot"
                        data-lifted={s.lifted === p.id || undefined}
                        data-room={s.room === p.id || undefined}
                        style={{ ['--slot' as string]: slot }}
                      >
                        <div className="esr-row esr-cols items-center">
                          <span className="flex min-w-0 items-center gap-2.5 pl-4">
                            <InitialsAvatar name={p.name} />
                            <span className="flex min-w-0 flex-col">
                              <span className="truncate text-sm font-medium text-foreground">{p.name}</span>
                              <span className="truncate text-xs text-muted-foreground">{p.title}</span>
                            </span>
                          </span>
                          {/* « — » tant que l'analyse tourne ; le chiffre roule depuis 0 à son arrivée. */}
                          <ScoreValue score={known ? p.score : null} confidence={known ? p.confidence : null} />
                          <span className="esr-wide">
                            <StatusBadge tone={status.tone} pulse={status.pulse}>
                              {status.label}
                            </StatusBadge>
                          </span>
                          <span className="esr-wide whitespace-nowrap font-mono text-xs tabular-nums text-muted-foreground">{p.added}</span>
                        </div>
                      </div>
                    );
                  })}
                  {/* Quatrième ligne, du remplissage : la scène la tranche (gros plan). */}
                  <div className="esr-slot esr-slot--filler" aria-hidden style={{ ['--slot' as string]: 3 }}>
                    <div className="esr-row esr-cols items-center">
                      <span className="flex items-center gap-2.5 pl-4">
                        <Bar w={32} h={32} r={16} tone={2} />
                        <span>
                          <Bar w={104} h={8} r={4} tone={2} />
                          <Bar w={64} h={7} r={3.5} tone={1} className="esr-filler__sub" />
                        </span>
                      </span>
                    </div>
                  </div>
                </div>
              </Panel>
            </div>
          </AppWindow>
        </div>
      )}
    </Stage>
  );
}
