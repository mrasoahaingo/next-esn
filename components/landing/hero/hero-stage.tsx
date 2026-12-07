'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Stage } from '@/components/stageshow/kit/stage';
import type { Act, Script } from '@/components/stageshow/kit/act';
import { CANDIDATE_EMAIL, HeroReview, type HeroReviewApi } from '@/components/landing/hero-review';
import { StatusBadge } from '@/components/app/status-badge';
import './hero-stage.css';

/**
 * La fenêtre du héros jouée une fois, comme une démonstration (gold
 * `hero-demo` : temps nommés, curseur, une carte qui vient devant), puis
 * rendue au visiteur. Ce n'est pas une copie : c'est la vraie fenêtre
 * (HeroReview, composée des composants de l'app), pilotée par le script avec
 * sa propre logique.
 *
 * Temps (voir REHEARSAL.md) : 1 le curseur ouvre la citation du CV de Kafka
 * (Partiel) ; 2 il la referme ; 3 il clique « Rédiger les e-mails » : l'étape
 * « E-mails » du stepper s'allume ; 4 il clique « Générer les e-mails » : la
 * génération démarre, « E-mail candidat » passe « En cours » et la carte de
 * l'e-mail monte au bord de la fenêtre ; 5 il sort ; 6 tenue.
 *
 * Poster = l'état final (rendu serveur, sans script, mouvement réduit, sous
 * 60rem). Avec script et mouvement, à partir de 60rem, la fenêtre est masquée
 * dès la première peinture (CSS, html.m-enter) le temps de revenir à
 * l'analyse, puis entre en fondu dès l'hydratation ; la démo joue quand un
 * quart de la scène est à l'écran : rien ne recule sous les yeux. Un
 * appui ou une touche du visiteur, n'importe où, arrête tout net à l'état de
 * ce moment ; s'il quitte la scène des yeux (défilement, autre onglet), elle
 * ne reprend pas : il retrouve la fenêtre où il l'a laissée.
 */
type S = { mail: boolean };
const initial: S = { mail: false };
const poster: S = { mail: true };
/** Les vues derrière la fenêtre, du plus proche au plus loin. */
const STACK: ReadonlyArray<string> = ['Mission · Tech lead Java', 'CV · Camille Durand'];

const WIDE = '(min-width: 60rem) and (prefers-reduced-motion: no-preference)';
const subscribe = (cb: () => void): (() => void) => {
  const mq = window.matchMedia(WIDE);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};

/**
 * Ramène une cible à l'écran dans la fenêtre qui défile (et elle seule : la
 * page ne bouge jamais), si elle n'y est pas. Mesuré en pixels de la scène
 * (a.rect).
 */
async function reveal(a: Act<S>, name: string): Promise<void> {
  const box = document.querySelector<HTMLElement>('.eg-hero .eg-hero__window');
  if (!box) return;
  const r = a.rect(name);
  const b = a.rect('hero-window');
  if (!r.height || (r.y >= b.y + 8 && r.y + r.height <= b.y + b.height - 72)) return;
  box.scrollBy({ top: r.y - b.y - b.height * 0.4, behavior: 'smooth' });
  await a.wait(500);
}

export function HeroStage(): React.JSX.Element {
  const api = useRef<HeroReviewApi | null>(null);
  const played = useRef(false);
  const [live, setLive] = useState(false);
  const [halted, setHalted] = useState(false);
  const wide = useSyncExternalStore(subscribe, () => window.matchMedia(WIDE).matches, () => false);
  /** Moment où la fenêtre est revenue à l'analyse et a commencé d'entrer. */
  const openedAt = useRef<number | null>(null);

  // Ouverture, une fois : la relecture revient à l'analyse du matching (la
  // fenêtre est encore masquée), puis la fenêtre entre en fondu.
  const open = useCallback((): void => {
    if (openedAt.current !== null) return;
    api.current?.restart();
    openedAt.current = performance.now();
    setLive(true);
  }, []);

  // 2026-12-07 (quick-261207-tc2) : la fenêtre entre dès l'hydratation, sans
  // attendre que la démo parte (un quart de la scène à l'écran : sur un écran
  // bas, jamais avant un défilement, et seul le repli CSS de 3 s la montrait).
  // Deux images d'attente : la scène a quitté son poster pour son départ.
  useEffect(() => {
    if (!wide) return;
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(open);
    });
    return () => cancelAnimationFrame(id);
  }, [wide, open]);

  const script = useMemo<Script<S> | undefined>(() => {
    if (!wide) return undefined;
    return async (a: Act<S>) => {
      // Une seule lecture : interrompue hors champ, la scène ne rejoue pas
      // (ce serait reculer sous les yeux) ; la carte reprend sa place.
      if (played.current) {
        a.put({ mail: true });
        setHalted(true);
        return;
      }
      played.current = true;
      // Ouverture faite au montage, sinon maintenant ; l'analyse se lit 1,4 s
      // avant le premier geste, ce qui en reste (400 ms au moins).
      open();
      await a.wait(Math.max(400, 1400 - (performance.now() - (openedAt.current ?? performance.now()))));

      // 1. Kafka (Partiel) : ouvrir sa citation du CV, la lire.
      a.mark('citation');
      await reveal(a, 'quote-kafka');
      await a.move({ at: 'quote-kafka', x: 0.25, y: 0.6 });
      await a.wait(200);
      await a.click();
      api.current?.quote('kafka');
      await a.wait(2300);

      // 2. La refermer, d'un second clic sur la même ligne.
      a.mark('referme');
      await a.click();
      api.current?.quote(null);
      await a.wait(700);

      // 3. Le bouton principal de l'étape : « Rédiger les e-mails ».
      a.mark('emails');
      await reveal(a, 'primary');
      await a.move({ at: 'primary', x: 0.5, y: 0.55 });
      await a.wait(220);
      await a.click();
      api.current?.primary();
      await a.wait(1400);

      // 4. Le même bouton, devenu « Générer les e-mails » : la génération part,
      // « E-mail candidat » passe « En cours », la carte de l'e-mail sort.
      a.mark('generer');
      await a.move({ at: 'primary', x: 0.5, y: 0.55 });
      await a.wait(200);
      await a.click();
      api.current?.primary();
      await a.wait(500);
      await reveal(a, 'mail-candidate');
      a.put({ mail: true });
      await a.wait(1600);

      // 4. Le curseur sort, par la droite.
      a.mark('sortie');
      const frame = a.rect('hero-window');
      await a.move({ x: frame.x + frame.width + 48, y: frame.y + frame.height * 0.72 });

      // 5. Tenue sur l'état final : les deux cartes en place.
      a.mark('fin');
      await a.wait(2200);
    };
  }, [wide, open]);

  // La main au visiteur : un appui ou une touche, n'importe où sur la page,
  // arrête la scène net (les événements du script ne sont pas « isTrusted »).
  useEffect(() => {
    if (!wide || halted) return;
    const takeOver = (e: Event) => {
      if (!e.isTrusted) return;
      setHalted(true);
      setLive(true);
      api.current?.freeze();
    };
    document.addEventListener('pointerdown', takeOver, true);
    document.addEventListener('keydown', takeOver, true);
    return () => {
      document.removeEventListener('pointerdown', takeOver, true);
      document.removeEventListener('keydown', takeOver, true);
    };
  }, [wide, halted]);

  return (
    // r20 : la fenêtre est à plat (plus de plan incliné) ; la scène mesure ses
    // cibles à l'écran, comme partout.
    <div className="eg-hero__live" data-live={live || undefined}>
      <Stage<S>
        width={596}
        height={716}
        fluid
        initial={initial}
        poster={poster}
        script={script}
        play="once"
        rewind={false}
        halt={halted}
        cursor={halted || !wide ? undefined : { at: { x: 540, y: 640 }, idle: 1600 }}
        theme="dark"
        className="eg-ss-hero"
      >
        {(s) => (
          <>
            {/* La feuille : la fenêtre et ce qui s'accroche à ses bords (la pile
                derrière, la carte de l'e-mail devant) ; sa hauteur est celle de la
                fenêtre, au plus celle de la scène (elle défile dedans). */}
            <div className="eg-hero__sheet">
              {/* La pile : des barres de titre seules, sans bouton, derrière la fenêtre. */}
              {STACK.map((title, i) => (
                <div key={title} className="eg-stack" style={{ ['--i' as string]: i + 1 }} aria-hidden>
                  <span className="eg-stack__dot" />
                  {title}
                </div>
              ))}
              <div className="eg-hero__window" data-target="hero-window">
                <HeroReview apiRef={api} />
              </div>
              {/* Ce qui sort : l'e-mail candidat que la génération du temps 4 écrit. */}
              <div className="eg-float eg-float--mail ly-float" data-in={s.mail || undefined} aria-hidden>
                <p className="eg-float__row">
                  <span className="eg-float__kind">E-mail candidat</span>
                  <StatusBadge tone="info" pulse>
                    En cours
                  </StatusBadge>
                </p>
                <p className="eg-float__title">{CANDIDATE_EMAIL.subject}</p>
              </div>
            </div>
          </>
        )}
      </Stage>
    </div>
  );
}
