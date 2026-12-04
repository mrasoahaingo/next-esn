'use client';

import { Bar, Collapse, Roll, Stage, Stream, type Act } from '@/components/landing/stage/kit';
import { StatusBadge, type StatusTone } from '@/components/app/status-badge';
import { InitialsAvatar } from '@/components/app/initials-avatar';
import { Row } from '@/components/stageshow/kit/parts/Row';
import './stage.css';
import './soon.css';

/**
 * Carte « Bientôt · Prospection » (r30, stageshow) : une liste de prospects
 * fictifs, chaque ligne une `Row` du kit (gold `payout-flow` pour le rythme :
 * arrivées lentes qui se chevauchent, un temps de lecture, un dénouement qui
 * tient). Trois lignes arrivent (la troisième en barres, elle file sous le
 * pied de la scène : seul le remplissage se coupe), puis le premier message se rédige sous sa
 * ligne, mot à mot, déjà en place ; son statut roule « À rédiger » →
 * « Message prêt » et la coche se remplit. Rien ne part : c'est un brouillon.
 * Poster = l'état final. Mots réels : les trois fonctions, leurs entreprises
 * (exemples déjà sur la page) et le brouillon ; le reste en barres.
 */
const PROSPECTS = [
  { id: 'achats', name: 'Directrice des achats IT', org: 'Assureur, La Défense', ini: 'DA' },
  { id: 'delivery', name: 'Responsable delivery', org: 'Banque de détail, Lyon', ini: 'RD' },
  { id: 'cto', name: 'CTO', org: 'Éditeur SaaS, Nantes', ini: 'ML' },
] as const;
const DRAFT = 'Bonjour, votre équipe data se renforce en janvier : trois profils sont positionnés sur votre besoin, score à l’appui.';
const WORDS = DRAFT.split(' ').length;

type S = { shown: number; draft: boolean; words: number; ready: boolean };
const initial: S = { shown: 0, draft: false, words: 0, ready: false };
const poster: S = { shown: PROSPECTS.length, draft: true, words: WORDS, ready: true };

async function script(a: Act<S>): Promise<void> {
  await a.wait(500);
  a.mark('rows');
  for (let i = 1; i <= PROSPECTS.length; i++) {
    a.put({ shown: i });
    await a.wait(260);
  }
  await a.wait(900);
  a.mark('draft');
  // Le pli s'ouvre d'abord, les mots arrivent un temps après : ouvert et
  // rempli dans la même frame, le pli se mesurait faux puis sautait.
  a.put({ draft: true });
  await a.wait(320);
  for (let i = 1; i <= WORDS; i++) {
    a.put({ words: i });
    await a.wait(48);
  }
  await a.wait(350);
  a.mark('ready');
  a.put({ ready: true });
  await a.wait(2800);
}

/** Le ton de la pastille d'état (`StatusBadge` de l'app) : en cours, prêt, en attente. */
function tone(i: number, ready: boolean): StatusTone {
  if (i === 0) return ready ? 'ok' : 'info';
  return 'neutral';
}

function status(i: number, ready: boolean): string {
  if (i === 0) return ready ? 'Message prêt' : 'À rédiger';
  return i === 1 ? 'À contacter' : 'À relire';
}

export function ProspectStage(): React.JSX.Element {
  return (
    <Stage<S> width={360} height={248} fluid initial={initial} poster={poster} script={script} play="once" theme="dark" className="eg-ss esp">
      {(s) => (
        <div className="esp-list eg-app">
          <div className="esp-head">
            <span className="esp-head__title">Prospects</span>
            <StatusBadge tone="info">Cette semaine</StatusBadge>
          </div>
          {PROSPECTS.map((p, i) => (
            <div key={p.id} className="esp-item">
              <Collapse open={s.shown > i} reveal="drop">
                {/* La troisième ligne est du remplissage (barres, initiales) : elle file sous le
                    pied de la scène, seul le remplissage se coupe (framing.md). */}
                <div className="esp-row">
                  <Row
                    lead={<InitialsAvatar name={p.ini.split('').join(' ')} />}
                    title={i === 2 ? <Bar w={92} h={8} r={4} /> : p.name}
                    subtitle={i === 2 ? <Bar w={120} h={7} r={3.5} /> : p.org}
                    meta={
                      i === 2 ? (
                        <Bar w={48} h={7} r={3.5} />
                      ) : (
                        <StatusBadge tone={tone(i, s.ready)} pulse={i === 0 && !s.ready}>
                          <Roll>{status(i, s.ready)}</Roll>
                        </StatusBadge>
                      )
                    }
                  />
                </div>
              </Collapse>
              {i === 0 ? (
                /* Le brouillon est un pli à part, frère de la ligne (un pli dans un pli se
                   mesurait sur une ligne, puis sautait à deux). */
                <Collapse open={s.draft} reveal="drop">
                  <div className="esp-draft">
                    <StatusBadge tone="neutral" className="esp-draft__kind">
                      Brouillon
                    </StatusBadge>
                    <Stream className="esp-draft__text" text={DRAFT} count={s.words} />
                  </div>
                </Collapse>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </Stage>
  );
}
