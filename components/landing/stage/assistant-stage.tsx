'use client';

import { Bar, Collapse, Stage, Stream, type Act } from '@/components/landing/stage/kit';
import { StatusBadge } from '@/components/app/status-badge';
import { Text } from '@/components/stageshow/kit/window';
import { Field } from '@/components/stageshow/kit/controls/Field';
import './stage.css';
import './soon.css';

/**
 * Carte « Bientôt · Votre assistant Claude » (r30, stageshow, gold `ai-chat`,
 * copié tel quel : un fil en colonne simple, pas de `Thread`, dont le glissé
 * se mesurait mal dans une scène fluide) : un tour passé en barres, la
 * question tapée dans le composeur puis posée en bulle (Collapse « drop »,
 * par le bas), « Réflexion », la réponse qui s'écrit mot à mot déjà en
 * place, la source Esneo en dernier.
 * Pas d'étincelle, pas de violet. Poster = la réponse complète avec sa source.
 * Mots réels : la question, la réponse (le positionnement de Camille, déjà
 * sur la page : 84 / 100, fiabilité élevée, le vocabulaire de l'app) et la source.
 */
const Q = 'Où en sont les positionnements de Camille ?';
const A =
  'Un positionnement analysé : tech lead Java chez un assureur de La Défense, 84\u00a0/\u00a0100, fiabilité élevée. Les e-mails et le CV retravaillé restent à générer.';
const WORDS = A.split(' ').length;

type S = { draft: string; sent: boolean; phase: 'idle' | 'thinking' | 'answer'; words: number; source: boolean };
const initial: S = { draft: '', sent: false, phase: 'idle', words: 0, source: false };
const poster: S = { draft: '', sent: true, phase: 'answer', words: WORDS, source: true };

async function script(a: Act<S>): Promise<void> {
  await a.wait(600);
  a.mark('type');
  await a.type('draft', Q, { interval: 34 });
  await a.wait(350);
  a.mark('send');
  a.put({ sent: true, draft: '' });
  await a.wait(420);
  a.put({ phase: 'thinking' });
  await a.wait(1000);
  a.mark('stream');
  a.put({ phase: 'answer' });
  for (let i = 1; i <= WORDS; i++) {
    a.put({ words: i });
    await a.wait(38);
  }
  await a.wait(300);
  a.mark('source');
  a.put({ source: true });
  await a.wait(2600);
}

export function AssistantStage(): React.JSX.Element {
  return (
    <Stage<S> width={360} height={300} fluid initial={initial} poster={poster} script={script} play="once" theme="dark" className="eg-ss esa">
      {(s) => (
        <div className="esa-body eg-app">
          <div className="esa-head">
            <span className="esa-head__app">Claude</span>
            <span className="esa-head__link">
              <StatusBadge tone="ok">Esneo connecté</StatusBadge>
              <span className="esa-head__mcp">MCP</span>
            </span>
          </div>
          <div className="esa-thread">
            <div className="esa-past" aria-hidden>
              <Bar w={150} h={26} r={13} tone={1} className="esa-past__q" />
              <Bar w="78%" h={7} r={3.5} tone={2} />
              <Bar w="54%" h={7} r={3.5} tone={2} />
            </div>
            <Collapse open={s.sent} reveal="drop" from="below">
              <div className="esa-q">
                <Text>{Q}</Text>
              </div>
            </Collapse>
            <Collapse open={s.phase === 'thinking'}>
              <Text className="esa-thinking">Réflexion</Text>
            </Collapse>
            <Collapse open={s.phase === 'answer'}>
              <div className="esa-a">
                <Stream className="esa-stream" text={A} count={s.words} />
                <div className="esa-sources" data-on={s.source || undefined}>
                  <span className="esa-source">Esneo · positionnements de Camille Durand</span>
                </div>
              </div>
            </Collapse>
          </div>
          <Field className="esa-composer" value={s.draft} placeholder="Demander à Claude" focused={!s.sent} />
        </div>
      )}
    </Stage>
  );
}
