'use client';

import Image from 'next/image';
import { Bold, Italic, List, ListOrdered, Mail, Underline } from 'lucide-react';
import { Stage, Stream, type Act } from '@/components/landing/stage/kit';
import { Panel, PanelBody, PanelHeader } from '@/components/app/panel';
import { StatusBadge } from '@/components/app/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

/**
 * Écran 4 (quick-261204-pej : fidèle à l'app). Composition « cartes empilées »
 * (gold `stacked-cards`) : deux cartes de même largeur, à 12 px l'une de
 * l'autre ; en haut, le panneau « E-mail candidat » de l'étape E-mails du
 * positionnement (`EmailsGenerationStep.tsx`) ; dessous, la photo du
 * face-à-face. Mouvement : la génération tourne (« En cours ») ; l'objet arrive
 * dans son champ, puis « Rédaction du brouillon… » et son squelette sortent
 * (`EmailDraftStream`) et l'e-mail s'écrit mot à mot, chaque mot déjà à sa
 * place. Fin : l'éditeur (`EmailEditor`) et sa barre de mise en forme,
 * l'e-mail se relit et se modifie ; rien ne part seul. Poster = l'e-mail
 * complet dans l'éditeur. Pas d'étincelle, pas de violet.
 */
// Espaces insécables (6 janvier, espace fine avant le point d'interrogation) :
// collés en fin de ligne, ils comptent pour un seul mot dans le flux.
const BODY =
  'Bonjour Camille, une mission de tech lead Java chez un assureur de La Défense correspond à votre parcours. Avant de proposer votre dossier au client, pouvez-vous me confirmer votre disponibilité au 6 janvier ?';
const SUBJECT = 'Mission tech lead Java, une question avant d’envoyer votre dossier';
const WORDS = BODY.split(' ').length;
const TOOLS = [
  { label: 'Gras', Icon: Bold },
  { label: 'Italique', Icon: Italic },
  { label: 'Souligné', Icon: Underline },
  { label: 'Liste à puces', Icon: List, sep: true },
  { label: 'Liste numérotée', Icon: ListOrdered },
];
const PHOTO = {
  src: '/media/esneo/face-a-face.webp',
  alt: 'Dans un open space parisien, une ingénieure d’affaires et un consultant rient ensemble devant un ordinateur posé sur une table haute.',
};

type S = { subject: boolean; cleared: boolean; words: number; done: boolean };
const initial: S = { subject: false, cleared: false, words: 0, done: false };
const poster: S = { subject: true, cleared: true, words: WORDS, done: true };

async function script(a: Act<S>): Promise<void> {
  a.mark('drafting');
  await a.wait(900);
  a.mark('subject');
  a.put({ subject: true });
  await a.wait(700);
  // Le squelette sort d'abord (220 ms) ; le premier mot entre pendant qu'il
  // finit de sortir : pas de blanc.
  a.mark('clear');
  a.put({ cleared: true });
  await a.wait(120);
  a.mark('stream');
  for (let i = 1; i <= WORDS; i++) {
    a.put({ words: i });
    await a.wait(55);
  }
  await a.wait(350);
  a.mark('done');
  a.put({ done: true });
  await a.wait(2800);
}

export function EmailStage({ autoplay = false }: { autoplay?: boolean }): React.JSX.Element {
  return (
    <Stage<S>
      width={657}
      height={520}
      fluid
      initial={initial}
      poster={poster}
      script={script}
      play="once"
      autoplay={autoplay}
      theme="dark"
      className="eg-ss ese"
    >
      {(s) => (
        <div className="ese-stack">
          <Panel className="ese-card eg-app">
            <PanelHeader
              as="h3"
              icon={Mail}
              title="E-mail candidat"
              description="Proposition de la mission au candidat."
              actions={
                <span className="ese-busy" data-on={!s.done || undefined}>
                  <StatusBadge tone="info" pulse>
                    En cours
                  </StatusBadge>
                </span>
              }
            />
            <PanelBody className="flex flex-col gap-3" aria-hidden>
              <div className="flex flex-col gap-1.5">
                <span className="text-xs text-muted-foreground">Objet</span>
                {/* L'objet : un squelette dans son champ, puis le champ (grisé tant que la génération tourne). */}
                <span className="ese-subject">
                  <span className="ese-subject__sk flex h-8 items-center rounded-lg border border-input bg-field px-2.5" data-off={s.subject || undefined}>
                    <Skeleton className="h-3 w-56 max-w-full motion-reduce:animate-none" />
                  </span>
                  <span className="ese-subject__in" data-on={s.subject || undefined}>
                    <Input id="ese-subject" value={SUBJECT} readOnly disabled={!s.done} tabIndex={-1} />
                  </span>
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-xs text-muted-foreground">Corps</span>
                <div className="overflow-hidden rounded-lg border border-input bg-field">
                  {/* La barre de mise en forme est celle de l'éditeur : elle n'existe qu'une fois l'e-mail généré. */}
                  <div className="ese-tools" data-on={s.done || undefined}>
                    <div className="min-h-0 overflow-hidden">
                      <div className="flex items-center gap-0.5 border-b border-border px-2 py-1.5">
                        {TOOLS.map(({ label, Icon, sep }) => (
                          <span key={label} className="contents">
                            {sep ? <span className="mx-1 h-4 w-px bg-border" /> : null}
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              nativeButton={false}
                              render={<span />}
                              className="pointer-events-none text-muted-foreground"
                            >
                              <Icon className="h-4 w-4" />
                            </Button>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  {/* Le texte occupe sa place dès le départ (mots cachés, Stream) ; le
                      squelette est posé dessus et sort avant le premier mot. */}
                  <div className="ese-draft relative" data-cleared={s.cleared || undefined}>
                    <Stream className="ese-text px-3 py-2 text-sm text-foreground" text={BODY} count={s.words} />
                    <div className="ese-drafting pointer-events-none absolute inset-x-3 top-2 flex flex-col gap-2.5">
                      <span className="text-xs text-muted-foreground">Rédaction du brouillon…</span>
                      <Skeleton className="h-3 w-full motion-reduce:animate-none" />
                      <Skeleton className="h-3 w-[94%] motion-reduce:animate-none" />
                      <Skeleton className="h-3 w-[58%] motion-reduce:animate-none" />
                    </div>
                  </div>
                </div>
              </div>
            </PanelBody>
          </Panel>
          <figure className="ese-photo">
            <Image src={PHOTO.src} alt={PHOTO.alt} fill sizes="(min-width: 64rem) 560px, 100vw" />
            <figcaption className="eg-credit">Photographie générée par IA, personnes fictives</figcaption>
          </figure>
        </div>
      )}
    </Stage>
  );
}
