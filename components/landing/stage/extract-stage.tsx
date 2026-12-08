'use client';

import { FileText, Sparkles, Upload } from 'lucide-react';
import { Bar, Fly, Stage, type Act } from '@/components/landing/stage/kit';
import { AppWindow } from '@/components/landing/stage/app-window';
import { Panel, PanelHeader } from '@/components/app/panel';
import { StatusBadge } from '@/components/app/status-badge';
import { InitialsAvatar } from '@/components/app/initials-avatar';
import { StepDot, type StepDotState } from '@/components/app/step-dot';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatExtractionSummary } from '@/app/(app)/review/components/format-extraction-summary';
import { useRollingNumber } from '@/lib/hooks/useRollingNumber';
import { formatFileSize } from '@/lib/utils/format';
import { cn } from '@/lib/utils';

/**
 * Écran 1 (quick-261204-pej : fidèle à l'app). Composition « fenêtres qui se
 * chevauchent » (gold `overlap`) : le CV reçu, une feuille de papier, est posé
 * devant la coque de l'app ; son bord ne couvre que la barre latérale.
 * Mouvement : la feuille se soulève, son fichier vole jusqu'à la zone de dépôt
 * du tableau de bord (`CvDropzone`, variante panneau : « Déposez un CV, PDF ou
 * Word », « Parcourir »), qui s'allume ; posé, il devient la ligne du fichier
 * (« Envoi… » et sa jauge, puis « Création de la fiche… »). La fiche s'ouvre
 * (`/review/[id]`) : « CV en cours d'extraction », le panneau « Extraction »
 * (compteur, phrase de phase, « En cours ») et les onglets du dossier avec leurs
 * points d'étape ; chaque rubrique se résout dans l'ordre de l'app, le nom
 * remplace le titre dès l'identité extraite. Fin : la ligne « Extraction
 * terminée », « Enregistré », « Valider le CV ». Compact : la feuille réduite à
 * sa puce de fichier sur l'en-tête ; le vol en part. Poster = la fiche extraite.
 */
const NAME = 'Camille Durand';
const FILE = 'CV_Camille_Durand.pdf';
const BYTES = 412 * 1024;
const TABS: ReadonlyArray<{ label: string; phase: string; count?: number }> = [
  { label: 'Identité', phase: 'Extraction de l’identité…' },
  { label: 'Résumé', phase: 'Rédaction du résumé…' },
  { label: 'Compétences', phase: 'Analyse des compétences…', count: 24 },
  { label: 'Formations', phase: 'Extraction des formations…', count: 1 },
  { label: 'Expériences', phase: 'Analyse des expériences…', count: 6 },
];
const FIELDS = [
  { label: 'Prénom', value: 'Camille' },
  { label: 'Nom', value: 'Durand' },
  { label: 'Titre', value: 'Tech lead Java', full: true },
];
const [SIZE_VALUE, SIZE_UNIT] = formatFileSize(BYTES).split(' ');
const SUMMARY = formatExtractionSummary({ durationMs: 38_000, stepCount: TABS.length });

type Page = 'upload' | 'review';
type Send = 'idle' | 'uploading' | 'creating';
type S = { lift: boolean; fly: boolean; over: boolean; file: boolean; up: number; send: Send; page: Page; read: number; ready: boolean };
const initial: S = { lift: false, fly: false, over: false, file: false, up: 0, send: 'idle', page: 'upload', read: 0, ready: false };
const poster: S = { lift: false, fly: false, over: false, file: true, up: 1, send: 'creating', page: 'review', read: TABS.length, ready: true };

async function script(a: Act<S>): Promise<void> {
  await a.wait(700);
  a.mark('grab');
  a.put({ lift: true });
  await a.wait(380);
  a.mark('drag');
  a.put({ fly: true });
  await a.wait(520);
  a.put({ over: true });
  await a.wait(400);
  a.mark('drop');
  a.put({ file: true, fly: false, lift: false, send: 'uploading' });
  await a.wait(450);
  a.mark('upload');
  for (let i = 1; i <= 8; i++) {
    a.put({ up: i / 8 });
    await a.wait(110);
  }
  await a.wait(200);
  a.put({ send: 'creating' });
  await a.wait(750);
  a.mark('review');
  a.put({ page: 'review' });
  await a.wait(900);
  a.mark('read');
  for (let i = 1; i <= TABS.length; i++) {
    a.put({ read: i });
    await a.wait(520);
  }
  a.mark('ready');
  a.put({ ready: true });
  await a.wait(2600);
}

/** L'identité du fichier (icône, nom ; dessous, la phase de l'envoi) : la même géométrie au départ, en vol et posée. */
function FileId({ target, word }: { target?: string; word?: string }): React.JSX.Element {
  return (
    <span className="esx-file__id flex min-w-0 flex-1 items-center gap-3" data-target={target}>
      <span className="grid size-8 shrink-0 place-items-center rounded-md bg-primary/10 text-primary" aria-hidden>
        <FileText className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="esx-file__name block truncate text-sm font-medium text-foreground">{FILE}</span>
        {word !== undefined ? (
          <span
            key={word}
            className="esx-file__word block text-xs text-muted-foreground animate-in fade-in slide-in-from-bottom-1 duration-200 ease-out motion-reduce:animate-none"
          >
            {word || '\u00a0'}
          </span>
        ) : null}
      </span>
    </span>
  );
}

/** Le compteur d'un onglet roule quand les éléments arrivent (comme `TabCount` dans la fiche). */
function TabCount({ value }: { value: number }): React.JSX.Element {
  const shown = useRollingNumber(value);
  return <span className="font-mono text-xs tabular-nums text-muted-foreground">{shown}</span>;
}

function tabDot(i: number, read: number): StepDotState {
  if (read > i) return 'done';
  return read === i ? 'now' : 'todo';
}

export function ExtractStage({ autoplay = false }: { autoplay?: boolean }): React.JSX.Element {
  return (
    <Stage<S>
      width={657}
      height={496}
      fluid
      initial={initial}
      poster={poster}
      script={script}
      play="once"
      autoplay={autoplay}
      theme="dark"
      className="eg-ss esx"
    >
      {(s, rect) => {
        const to = rect('file-id');
        const anchor = rect('cv-file');
        // Le vol garde la taille de la ligne d'arrivée : aucun changement
        // d'échelle, aucun saut au relais.
        const from = anchor.width ? { ...to, x: anchor.x, y: anchor.y } : { ...to, y: to.y - 10 };
        const review = s.page === 'review';
        const busy = s.send !== 'idle';
        const named = s.read > 0;
        const phase = s.read < TABS.length ? TABS[s.read].phase : 'Finalisation…';
        return (
          <>
            <AppWindow path={review ? '/review/cv' : '/dashboard'} params={{ id: 'cv' }} className="esx-win">
              <div className="esx-app">
                {/* La barre latérale : du remplissage, que la feuille couvre. */}
                <aside className="esx-side" aria-hidden>
                  {[72, 88, 64, 80, 58].map((w, i) => (
                    <Bar key={`a${w}`} w={w} h={8} r={4} tone={i === 1 ? 3 : 2} />
                  ))}
                  <span className="esx-side__gap" />
                  {[84, 70, 90, 62].map((w) => (
                    <Bar key={`b${w}`} w={w} h={8} r={4} tone={2} />
                  ))}
                </aside>
                <div className="eg-ss-body esx-pages">
                  {/* Tableau de bord : le panneau d'invitation et sa zone de dépôt. */}
                  <div className="esx-page" data-on={!review || undefined} aria-hidden={review || undefined}>
                    <div className="text-base font-semibold tracking-[-0.01em] text-foreground">Importez votre premier CV.</div>
                    <div className="mt-1 text-sm text-muted-foreground">
                      Déposez un fichier PDF ou Word ci-dessous. L’extraction démarre aussitôt et vous ouvre la fiche du candidat.
                    </div>
                    <div
                      className="esx-file relative mt-4 grid min-h-16 rounded-lg px-3 py-3"
                      data-target="drop"
                      data-over={s.over || undefined}
                      data-file={s.file || undefined}
                    >
                      <span className="esx-file__edge outline-1 -outline-offset-1 outline-dashed outline-border" aria-hidden />
                      <span className="esx-file__glow bg-primary/5 outline-1 -outline-offset-1 outline-dashed outline-primary" aria-hidden />
                      <span className="esx-file__fill bg-muted/60" aria-hidden />
                      <span className="esx-drop flex items-center gap-3" aria-hidden={s.file || undefined}>
                        <span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
                          <Upload className="size-4" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1 text-sm text-foreground">
                          Déposez un CV, PDF ou Word
                          <span className="block text-xs text-muted-foreground">ou cliquez pour parcourir vos fichiers</span>
                        </span>
                        <span className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'esx-browse pointer-events-none shrink-0')}>
                          Parcourir
                        </span>
                      </span>
                      <span className="esx-file__row flex items-center gap-3" aria-hidden={!s.file || undefined}>
                        <FileId target="file-id" word={busy ? (s.send === 'uploading' ? 'Envoi…' : 'Création de la fiche…') : ''} />
                        <span className="esx-file__meta shrink-0 text-xs text-muted-foreground">
                          <span className="font-mono tabular-nums">{SIZE_VALUE}</span> {SIZE_UNIT}
                        </span>
                      </span>
                      {/* La jauge de l'envoi, sous la ligne, le temps de l'envoi (transform seul). */}
                      <span
                        className="esx-file__meter pointer-events-none absolute inset-x-3 bottom-1.5 h-0.5 overflow-hidden rounded-full bg-border"
                        data-on={s.send === 'uploading' || undefined}
                        aria-hidden
                      >
                        <span className="esx-file__gauge block h-full origin-left rounded-full bg-primary" style={{ transform: `scaleX(${s.up})` }} />
                      </span>
                    </div>
                  </div>

                  {/* La fiche du CV : en-tête de page, panneau « Extraction », onglets du dossier. */}
                  <div className="esx-page esx-page--review" data-on={review || undefined} aria-hidden={!review || undefined}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="esx-h1 flex min-w-0 items-center gap-2.5 font-display font-semibold tracking-[-0.03em] text-foreground">
                          <span className="esx-avatar" data-on={named || undefined}>
                            <InitialsAvatar name={NAME} />
                          </span>
                          <span className="truncate">
                            {named ? NAME : 'CV en cours d’extraction'}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-2 font-mono text-xs tabular-nums text-muted-foreground">
                          <span className="truncate">{FILE}</span>
                          <span className="esx-saved flex items-center gap-2" data-on={s.ready || undefined}>
                            <span aria-hidden>·</span>
                            <StatusBadge tone="neutral" className="font-sans">
                              Enregistré
                            </StatusBadge>
                          </span>
                        </div>
                      </div>
                      <span className="esx-validate" data-on={s.ready || undefined}>
                        <Button nativeButton={false} render={<span />} className="pointer-events-none">
                          Valider le CV
                        </Button>
                      </span>
                    </div>

                    <Panel className="esx-panel mt-3">
                      <PanelHeader
                        as="h3"
                        title="Extraction"
                        icon={Sparkles}
                        count={`${s.read}/${TABS.length}`}
                        description={s.ready ? undefined : s.read === 0 ? 'Transcription du PDF…' : phase}
                        className="border-b-0"
                        actions={
                          s.ready ? (
                            // La ligne mono (« Extraction terminée en 38 s · 5 étapes ») est masquée sous sm dans l'app : la scène est à cette largeur.
                            <Button variant="ghost" size="sm" nativeButton={false} render={<span />} className="pointer-events-none" title={SUMMARY}>
                              Voir le détail
                            </Button>
                          ) : (
                            <StatusBadge tone="info" pulse>
                              En cours
                            </StatusBadge>
                          )
                        }
                      />
                    </Panel>

                    <div className="esx-tabs mt-3 flex h-10 items-stretch gap-5 border-b border-border">
                      {TABS.map((t, i) => {
                        const done = s.read > i;
                        return (
                          <span
                            key={t.label}
                            className={cn(
                              'relative inline-flex flex-none items-center gap-1.5 text-sm font-medium whitespace-nowrap',
                              i === 0 ? 'text-foreground' : 'text-foreground/60',
                            )}
                          >
                            {s.ready ? null : <StepDot state={tabDot(i, s.read)} />}
                            {t.label}
                            {t.count && done ? <TabCount value={t.count} /> : null}
                            {i === 0 ? <span className="absolute inset-x-0 bottom-0 h-0.5 bg-foreground" aria-hidden /> : null}
                          </span>
                        );
                      })}
                    </div>

                    <div className="esx-fields mt-3 grid grid-cols-2 gap-x-3 gap-y-2.5" data-ready={named || undefined}>
                      {FIELDS.map((f) => (
                        <span key={f.label} className={cn('flex min-w-0 flex-col gap-1.5', f.full && 'col-span-2')}>
                          <span className="text-xs text-muted-foreground">{f.label}</span>
                          <span className="esx-slot">
                            <Bar w="100%" h={32} r={8} tone={1} className="esx-sk" />
                            <span className="esx-input">
                              <Input id={`esx-field-${f.label}`} value={f.value} readOnly tabIndex={-1} className="pointer-events-none" />
                            </span>
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </AppWindow>
            {/* Le CV reçu : du papier, devant la fenêtre. Son pied porte le
                fichier, d'où part le vol. */}
            <section
              className="esx-cv"
              data-lifted={s.lift || undefined}
              data-fly={(s.lift && !s.file) || undefined}
              data-gone={review || undefined}
              aria-hidden
            >
              <p className="esx-cv__name">{NAME}</p>
              <p className="esx-cv__role">Tech lead Java · 11 ans · Paris</p>
              <div className="esx-cv__more">
                <p className="esx-cv__h">Expériences</p>
                <p className="esx-cv__strong">2022 – aujourd’hui · Assureur IARD</p>
                <p>Tech lead d’une squad de 5 développeurs.</p>
                <p className="esx-cv__strong">2019 – 2022 · Éditeur, Lyon</p>
              </div>
              <div className="esx-cv__file">
                <FileId target="cv-file" />
              </div>
            </section>
            <Fly from={from} to={to} go={s.fly} held={s.lift && !s.file} duration={900}>
              <span className="esx-ghost">
                <FileId word="" />
              </span>
            </Fly>
          </>
        );
      }}
    </Stage>
  );
}
