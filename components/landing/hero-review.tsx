'use client';

import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import { Bold, ChevronRight, Gauge, Italic, List, ListOrdered, Mail, Underline, Wrench } from 'lucide-react';
import type { PositioningAnalysis, PositioningEmail } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/app/page-header';
import { Panel, PanelBody, PanelHeader } from '@/components/app/panel';
import { StatusBadge } from '@/components/app/status-badge';
import { buildBreadcrumbs } from '@/components/app-breadcrumbs';
import { buildMissionPositionHeadline } from '@/lib/services/positioning.service';
import { matchScoreConfidenceShortLabel } from '@/lib/utils/match-score-confidence';
import { formatStepSummaryLine, type StepStateRow } from '@/lib/workflow/compute-step-status';
import { getFrenchStepShortLabel } from '@/lib/workflow/workflow-step-labels';
import {
  PositioningStepper,
  type PositioningStep,
} from '@/app/(app)/review/[id]/positioning/[positioningId]/components/PositioningStepper';
import { ScoreGauge } from '@/app/(app)/review/[id]/positioning/[positioningId]/components/ScoreGauge';
import { SkillPoint } from '@/app/(app)/review/[id]/positioning/[positioningId]/components/SkillPoint';
import { EmailDraftStream } from '@/app/(app)/review/[id]/positioning/[positioningId]/components/EmailDraftStream';
import { WorkflowStatusPanel } from '@/app/(app)/review/[id]/positioning/[positioningId]/components/WorkflowStatusPanel';
import { countStrongSkills } from '@/app/(app)/review/[id]/positioning/[positioningId]/components/matching-readout';
import {
  confidenceBadge,
  formatStrongSkillsCount,
} from '@/app/(app)/review/[id]/positioning/[positioningId]/components/relevance-badge';
import { fr } from '@/components/site/fr';

/**
 * La grande fenêtre du héros : la page réelle d'un positionnement
 * (`app/(app)/review/[id]/positioning/[positioningId]/page.tsx`), recomposée avec les
 * composants de l'app (PageHeader, PositioningStepper, ScoreGauge, SkillPoint,
 * WorkflowStatusPanel, EmailDraftStream, Panel, StatusBadge, Button). Étape 1 :
 * l'analyse du matching (Score, Compétences, « Citation du CV ») et le bouton
 * principal « Rédiger les e-mails » ; étape 2 : les deux panneaux d'e-mails,
 * puis « Générer les e-mails » et le brouillon qui s'écrit. Rien d'autre que
 * ce que l'app sait faire. Consultant et mission fictifs.
 */

type SkillMatch = NonNullable<PositioningAnalysis['skillMatches']>[number];
type Gen = 'idle' | 'running';

const CANDIDATE = 'Camille Durand';
const MISSION = buildMissionPositionHeadline({ title: 'Tech lead Java', company: 'Assureur IARD' }) ?? '';
const CV_FILE = 'CV_Camille_Durand.pdf';
const SCORE = 84;
const CONFIDENCE = 'high' as const;

const SKILLS: ReadonlyArray<Partial<SkillMatch> & { id: string }> = [
  {
    id: 'java',
    skill: 'Java 17 et Spring Boot',
    category: 'Back-end',
    relevance: 'strong',
    comment: fr('6 ans de pratique, dont la mission en cours.'),
    evidenceQuote: fr('Migration du moteur de tarification vers Spring Boot 3 (2024)'),
  },
  {
    id: 'kafka',
    skill: 'Kafka',
    category: 'Messagerie',
    relevance: 'partial',
    comment: fr('Une seule mention, sur un projet de 2019.'),
    evidenceQuote: fr('Bus d’événements Kafka pour les notifications clients (2019)'),
  },
  {
    id: 'lead',
    skill: 'Encadrement d’équipe',
    relevance: 'strong',
    comment: fr('Tech lead d’une équipe de 5 développeurs.'),
    evidenceQuote: fr('Encadrement de 5 développeurs : revues de code, rituels agiles'),
  },
  {
    id: 'k8s',
    skill: 'Kubernetes',
    category: 'Cloud',
    relevance: 'missing',
    comment: fr('Demandé par la fiche, absent du CV.'),
    evidenceQuote: 'NO_EVIDENCE',
    note: fr('La fiche le classe « Souhaitable » : à aborder avec le candidat.'),
  },
];

const SUMMARY = fr(
  'Profil solide sur Java et l’encadrement, au cœur de la mission. Kafka reste à confirmer ; Kubernetes, souhaitable, n’apparaît pas dans le CV.',
);

/** Les deux brouillons que l'IA écrit à l'étape 2 (HTML, comme le flux réel). */
export const CANDIDATE_EMAIL = {
  subject: fr('Mission tech lead Java chez un assureur : disponible au 6 janvier ?'),
  body: [
    fr('<p>Bonjour Camille,</p>'),
    fr('<p>Un assureur IARD de La Défense cherche un tech lead Java pour sa plateforme de tarification. Votre migration vers Spring Boot 3 correspond exactement à son besoin.</p>'),
    fr('<p>Seriez-vous disponible au 6 janvier ? Je peux vous présenter la mission cette semaine.</p>'),
  ].join(''),
};
const CLIENT_EMAIL = {
  subject: fr('Tech lead Java : proposition de Camille Durand'),
  body: [
    fr('<p>Bonjour,</p>'),
    fr('<p>Suite à votre demande, je vous propose Camille Durand, tech lead Java depuis six ans. Elle a mené la migration d’un moteur de tarification vers Spring Boot 3 et encadre une équipe de 5 développeurs.</p>'),
  ].join(''),
};

const wordsOf = (html: string): number => html.replace(/<[^>]*>/g, ' ').split(/\s+/).filter(Boolean).length;
const STREAM_WORDS = Math.max(wordsOf(CANDIDATE_EMAIL.body), wordsOf(CLIENT_EMAIL.body));
/** Un mot toutes les 90 ms, comme un flux réel lu à l'écran. */
const WORD_MS = 90;

/** Le HTML tronqué à ses `n` premiers mots (balises gardées, fermées par le navigateur). */
function firstWords(html: string, n: number): string {
  let left = n;
  return html.replace(/(<[^>]*>)|([^<]+)/g, (_m, tag: string | undefined, text: string | undefined) => {
    if (tag) return left > 0 ? tag : '';
    const parts = (text ?? '').split(/(\s+)/);
    let out = '';
    for (const p of parts) {
      if (/^\s+$/.test(p) || p === '') {
        if (left > 0) out += p;
        continue;
      }
      if (left <= 0) break;
      out += p;
      left -= 1;
    }
    return out;
  });
}

function draftOf(email: { subject: string; body: string }, words: number): Partial<PositioningEmail> | null {
  if (words <= 0) return null;
  return { subject: email.subject, body: firstWords(email.body, words) };
}

/** Les étapes du flux de génération des e-mails (`positioningGenerate`, mode `emails`). */
const GEN_KEYS = ['email', 'emailFirstContact', 'emailBulletPoints', 'candidateEmail'] as const;
function genRows(words: number): StepStateRow[] {
  return GEN_KEYS.map((key) => ({
    stepKey: key,
    label: getFrenchStepShortLabel('positioningGenerate', key, 'emails'),
    status:
      key === 'email' || key === 'candidateEmail'
        ? 'running'
        : key === 'emailFirstContact' && words >= STREAM_WORDS
          ? 'running'
          : 'pending',
  }));
}

/**
 * L'état affiché sans script (rendu serveur, mouvement réduit, téléphone) :
 * celui où s'arrête la démo, l'étape « E-mails » en cours de génération,
 * les brouillons écrits.
 */
export const POSTER = { step: 2 as PositioningStep, gen: 'running' as Gen, words: STREAM_WORDS };

/** Ce que la scène animée du héros (components/landing/hero) peut faire. */
export type HeroReviewApi = {
  /** Retour à l'analyse du matching (scène masquée par sa page à ce moment). */
  restart: () => void;
  /** Ouvre la citation d'une compétence (ou referme, avec null), comme un clic dessus. */
  quote: (id: string | null) => void;
  /** Le clic sur le bouton principal : « Rédiger les e-mails », puis « Générer les e-mails ». */
  primary: () => void;
  /** La main au visiteur : le flux s'arrête où il en est. */
  freeze: () => void;
};

export function HeroReview({ apiRef }: { apiRef?: MutableRefObject<HeroReviewApi | null> } = {}): React.JSX.Element {
  const [step, setStep] = useState<PositioningStep>(POSTER.step);
  const [gen, setGen] = useState<Gen>(POSTER.gen);
  const [words, setWords] = useState(POSTER.words);
  const [streaming, setStreaming] = useState(false);
  const [quote, setQuote] = useState<string | null>(null);
  const [variant, setVariant] = useState('full');
  const rootRef = useRef<HTMLDivElement>(null);

  const running = gen === 'running';

  // Le brouillon s'écrit mot à mot tant que le flux tourne.
  useEffect(() => {
    if (!streaming || !running || words >= STREAM_WORDS) return;
    const id = window.setTimeout(() => setWords((w) => w + 1), WORD_MS);
    return () => window.clearTimeout(id);
  }, [streaming, running, words]);

  const toStep = (next: PositioningStep): void => {
    if (running) return;
    setQuote(null);
    setStep(next);
    rootRef.current?.closest('.eg-hero__window')?.scrollTo({ top: 0 });
  };

  const generate = (): void => {
    if (running) return;
    setWords(0);
    setGen('running');
    setStreaming(true);
  };

  const cancel = (): void => {
    setStreaming(false);
    setGen('idle');
    setWords(0);
  };

  const primaryRef = useRef<() => void>(() => {});
  useEffect(() => {
    primaryRef.current = step === 1 ? () => toStep(2) : generate;
  });

  useEffect(() => {
    if (!apiRef) return;
    apiRef.current = {
      restart: () => {
        setStreaming(false);
        setGen('idle');
        setWords(0);
        setQuote(null);
        setStep(1);
        rootRef.current?.closest('.eg-hero__window')?.scrollTo({ top: 0 });
      },
      quote: setQuote,
      primary: () => primaryRef.current(),
      freeze: () => setStreaming(false),
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef]);

  // ─── En-tête de page : titre, description d'étape, méta mono, une primaire ───
  const strong = countStrongSkills([...SKILLS]);
  const meta = [
    `${SCORE} / 100`,
    `fiabilité ${matchScoreConfidenceShortLabel(CONFIDENCE).toLowerCase()}`,
    `${strong.strong} compétence${strong.strong > 1 ? 's' : ''} forte${strong.strong > 1 ? 's' : ''} sur ${strong.total}`,
  ].join(' · ');
  const primary = running
    ? { label: 'Générer', disabled: true }
    : step === 1
      ? { label: 'Rédiger les e-mails', disabled: false }
      : { label: 'Générer les e-mails', disabled: false };
  const confidence = confidenceBadge(CONFIDENCE);
  const rows = genRows(words);
  const crumbs = buildBreadcrumbs('/review/c/positioning/p', { id: 'c', positioningId: 'p' });

  return (
    <div
      ref={rootRef}
      className="eg-glass eg-glass--photo eg-review eg-appui"
      data-ui="window"
      role="group"
      aria-label="Exemple : un positionnement dans Esneo"
      data-step={step}
    >
      {/* L'en-tête de la coque : le fil d'Ariane réel. */}
      <nav aria-label="Fil d’Ariane" className="eg-app__bar">
        <ol className="flex min-w-0 items-center gap-1 text-sm">
          {crumbs.map((c, i) => {
            const last = i === crumbs.length - 1;
            return (
              <li key={c.label} className="flex min-w-0 items-center gap-1">
                {i > 0 ? <ChevronRight className="size-3.5 shrink-0 text-muted-foreground/60" aria-hidden /> : null}
                <span
                  aria-current={last ? 'page' : undefined}
                  className={last ? 'truncate font-medium text-foreground' : 'truncate text-muted-foreground'}
                >
                  {c.label}
                </span>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="eg-app__page">
        <PageHeader
          title={`${CANDIDATE} × ${MISSION}`}
          description={step === 1 ? 'Analyse du matching' : 'E-mails à relire'}
          meta={
            <>
              <span>{meta}</span>
              <span aria-hidden> · </span>
              <span>Ouvrir le CV</span>
              <span aria-hidden> · </span>
              <span>Fiche mission</span>
              <span aria-hidden> · </span>
              <span>Enregistrement automatique</span>
            </>
          }
          actions={
            <>
              {running ? (
                <Button type="button" variant="ghost" onClick={cancel}>
                  Annuler
                </Button>
              ) : null}
              <Button
                type="button"
                disabled={primary.disabled}
                onClick={() => primaryRef.current()}
                data-target="primary"
                data-cursor="pointer"
              >
                {primary.label}
              </Button>
            </>
          }
          status={
            running ? (
              <WorkflowStatusPanel
                kind="generation"
                state="running"
                rows={rows}
                summaryLine={formatStepSummaryLine('positioningGenerate', rows, 'emails')}
              />
            ) : null
          }
        />

        <div data-target="stepper">
          <PositioningStepper
            current={step}
            // L'étape 3 (CV retravaillé) n'est pas montrée ici : son clic ne mène nulle part.
            onSelect={(s) => (s === 3 ? undefined : toStep(s))}
            disabledReason={(s) => (running && s !== step ? 'Une génération est en cours.' : null)}
          />
        </div>

        {step === 1 ? (
          <div className="flex flex-col gap-4">
            <Panel aria-labelledby="eg-score-h">
              <PanelHeader
                id="eg-score-h"
                icon={Gauge}
                title="Score"
                actions={
                  <Button variant="outline" size="sm" type="button">
                    Relancer l’analyse
                  </Button>
                }
              />
              <PanelBody>
                <div className="grid gap-4 @md:grid-cols-[auto_minmax(0,1fr)] @md:gap-6">
                  <div className="flex flex-col items-start gap-2.5">
                    <ScoreGauge score={SCORE} confidence={CONFIDENCE} />
                    <StatusBadge tone={confidence.tone}>{confidence.label}</StatusBadge>
                  </div>
                  <p className="min-w-0 text-sm leading-relaxed text-foreground">{SUMMARY}</p>
                </div>
              </PanelBody>
            </Panel>

            <Panel aria-labelledby="eg-skills-h">
              <PanelHeader
                id="eg-skills-h"
                icon={Wrench}
                title="Compétences"
                count={formatStrongSkillsCount(strong)}
              />
              <PanelBody padded={false}>
                <ul className="divide-y divide-border">
                  {SKILLS.map((s) => (
                    <SkillPoint
                      key={s.id}
                      skill={s}
                      cvFileName={CV_FILE}
                      open={quote === s.id}
                      onOpenChange={(o) => setQuote(o ? s.id : null)}
                      lineData={{ 'data-target': `quote-${s.id}`, 'data-cursor': 'pointer' }}
                    />
                  ))}
                </ul>
              </PanelBody>
            </Panel>
          </div>
        ) : (
          <div className="grid gap-4 @2xl:grid-cols-2">
            <Tabs value={variant} onValueChange={(v) => setVariant(String(v))} className="min-w-0 gap-0">
              <Panel aria-labelledby="eg-mail-client-h" className="h-full">
                <PanelHeader
                  id="eg-mail-client-h"
                  icon={Mail}
                  title="E-mail client"
                  actions={
                    running ? (
                      <StatusBadge tone="info" pulse>
                        En cours
                      </StatusBadge>
                    ) : (
                      <Button type="button" variant="outline" size="sm" onClick={generate}>
                        Générer
                      </Button>
                    )
                  }
                />
                <div className="border-b border-border px-4">
                  <TabsList variant="line" aria-label="Variante de l’e-mail client" className="h-10 gap-4">
                    <TabsTrigger value="full" className="flex-none px-0">
                      Complet
                    </TabsTrigger>
                    <TabsTrigger value="firstContact" className="flex-none px-0">
                      Premier contact
                    </TabsTrigger>
                    <TabsTrigger value="bulletPoints" className="flex-none px-0">
                      Points clés
                    </TabsTrigger>
                  </TabsList>
                </div>
                <PanelBody>
                  {running ? (
                    <EmailDraftStream
                      email={variant === 'full' ? draftOf(CLIENT_EMAIL, words) : null}
                      title="Génération : E-mail complet de positionnement"
                    />
                  ) : (
                    <EmptyEmail title="E-mail complet de positionnement" />
                  )}
                </PanelBody>
              </Panel>
            </Tabs>

            <Panel aria-labelledby="eg-mail-candidate-h" data-target="mail-candidate">
              <PanelHeader
                id="eg-mail-candidate-h"
                icon={Mail}
                title="E-mail candidat"
                description="Proposition de la mission au candidat."
                actions={
                  running ? (
                    <StatusBadge tone="info" pulse>
                      En cours
                    </StatusBadge>
                  ) : undefined
                }
              />
              <PanelBody>
                {running ? (
                  <EmailDraftStream email={draftOf(CANDIDATE_EMAIL, words)} title="Génération : e-mail candidat" />
                ) : (
                  <EmptyEmail title="E-mail de proposition au candidat" />
                )}
              </PanelBody>
            </Panel>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * L'éditeur d'e-mail vide de l'étape 2, avant la première génération, à la
 * géométrie de `EmailEditor` (objet, barre de mise en forme, corps de 300 px)
 * sans charger TipTap sur la landing.
 */
function EmptyEmail({ title }: { title: string }): React.JSX.Element {
  const tools = [
    { label: 'Gras', icon: Bold },
    { label: 'Italique', icon: Italic },
    { label: 'Souligné', icon: Underline },
  ];
  const lists = [
    { label: 'Liste à puces', icon: List },
    { label: 'Liste numérotée', icon: ListOrdered },
  ];
  return (
    <section aria-label={title}>
      <FieldGroup className="gap-4">
        <Field>
          <FieldLabel className="text-xs text-muted-foreground">Objet</FieldLabel>
          <Input value="" readOnly placeholder="Objet de l’e-mail" aria-label="Objet" />
        </Field>
        <Field>
          <FieldLabel className="text-xs text-muted-foreground">Corps</FieldLabel>
          <div className="overflow-hidden rounded-lg border border-input bg-field">
            <div role="toolbar" aria-label="Mise en forme" className="flex items-center gap-0.5 border-b border-border px-2 py-1.5">
              {tools.map(({ label, icon: Icon }) => (
                <Button key={label} type="button" variant="ghost" size="icon-xs" aria-label={label} className="text-muted-foreground hover:text-foreground">
                  <Icon className="h-4 w-4" />
                </Button>
              ))}
              <div className="mx-1 h-4 w-px bg-border" aria-hidden />
              {lists.map(({ label, icon: Icon }) => (
                <Button key={label} type="button" variant="ghost" size="icon-xs" aria-label={label} className="text-muted-foreground hover:text-foreground">
                  <Icon className="h-4 w-4" />
                </Button>
              ))}
            </div>
            <p className="min-h-[300px] px-3 py-2 text-sm text-muted-foreground">Corps de l’e-mail…</p>
          </div>
        </Field>
      </FieldGroup>
    </section>
  );
}
