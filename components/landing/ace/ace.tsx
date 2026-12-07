'use client';

import Image from 'next/image';
import type { ReactNode } from 'react';
import { Crown, Database, MessageCircleQuestion, ShieldCheck, Trash2, Users, Workflow } from 'lucide-react';
import { InitialsAvatar } from '@/components/app/initials-avatar';
import { Panel, PanelBody, PanelHeader } from '@/components/app/panel';
import { AlertDialogFooter, AlertDialogHeader } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectTrigger, SelectValue } from '@/components/ui/select';
import { fr } from '@/components/site/fr';
import { PHOTOS } from '@/components/site/images';
import { BackgroundGradient } from '@/components/ui/background-gradient';
import { BentoGrid, BentoGridItem } from '@/components/ui/bento-grid';
import { CardBody, CardContainer, CardItem } from '@/components/ui/3d-card';
import { HoverEffect } from '@/components/ui/card-hover-effect';
import { EncryptedText } from '@/components/ui/encrypted-text';
import { EvervaultCard } from '@/components/ui/evervault-card';
import { FlipWords, FlipWordsGhost } from '@/components/ui/flip-words';
import { FloatingDock } from '@/components/ui/floating-dock';
import { Highlight } from '@/components/ui/hero-highlight';
import { InfiniteMovingCards } from '@/components/ui/infinite-moving-cards';
import { LiquidGlass } from '@/components/ui/liquid-glass';
import { MagneticButton } from '@/components/ui/magnetic-button';
import { SparklesCore } from '@/components/ui/sparkles';
import { Spotlight } from '@/components/ui/spotlight';
import { TextGenerateEffect } from '@/components/ui/text-generate-effect';
import { Tooltip } from '@/components/ui/tooltip-card';
import { TracingBeam } from '@/components/ui/tracing-beam';
import WorldMap from '@/components/ui/world-map';
import './ace.css';

/**
 * r29 (2026-12-04, « essaye d'utiliser le max de composants Aceternity ») :
 * les composants du registre @aceternity assemblés pour la landing, chacun
 * habillé par ace.css sur les jetons « Verre doux ». Ce fichier ne contient
 * que la composition et la copie ; les composants eux-mêmes sont dans
 * components/ui (installés par shadcn, retouchés à la marge : voir leurs
 * en-têtes). Voir DESIGN.md r29 pour la carte des emplacements.
 */

/* ─── Héros ───────────────────────────────────────────────────────────── */

const KICKER_WORDS = ['les ESN', 'les cabinets de recrutement', 'les chasseurs de têtes'];
const KICKER_LONGEST = KICKER_WORDS.reduce((a, b) => (b.length > a.length ? b : a));

/**
 * Puce du héros : verre liquide (liquid-glass) et mots qui tournent (flip-words).
 * Un fantôme invisible de la variante la plus longue partage sa case de grille
 * (ace.css, .eg-kicker-slot) : la ligne garde la hauteur de la plus haute
 * variante, le héros ne change plus de hauteur au changement de mot (sur
 * téléphone, la puce passait de deux lignes à une et toute la page sautait).
 */
export function HeroKicker(): React.JSX.Element {
  return (
    <div className="eg-kicker-slot">
      <span className="eg-kicker-glass eg-kicker-ghost" aria-hidden>
        <span className="eg-hero__kicker hero__kicker eg-hero__kicker--ace">
          Logiciel de positionnement pour
          <FlipWordsGhost word={KICKER_LONGEST} className="eg-flip" />
        </span>
      </span>
      <LiquidGlass className="eg-kicker-glass" radius={20} bevelDepth={10} scale={24} aberration={2} frost={0.35} tint={0.6}>
        {/* Un div, pas un p : FlipWords rend un div (hydratation). */}
        <div className="eg-hero__kicker hero__kicker eg-hero__kicker--ace">
          Logiciel de positionnement pour
          <FlipWords words={KICKER_WORDS} duration={2800} className="eg-flip" />
        </div>
      </LiquidGlass>
    </div>
  );
}

/** Titre du héros : le dossier surligné d'une lumière pastel (hero-highlight › Highlight). */
export function HeroTitle(): React.JSX.Element {
  return (
    <>
      Vous choisissez le profil. Esneo fait <Highlight className="eg-hl">le dossier</Highlight>.
    </>
  );
}

/** Chapeau du héros : les mots apparaissent un à un (text-generate-effect). */
export function HeroLead({ text }: { text: string }): React.JSX.Element {
  return <TextGenerateEffect words={fr(text)} className="eg-hero__lead hero__lead eg-tge" duration={0.6} />;
}

/** Projecteur blanc posé une fois au chargement (spotlight). */
export function HeroSpot(): React.JSX.Element {
  return (
    <div className="eg-spot" aria-hidden>
      <Spotlight className="eg-spot__light" fill="white" />
    </div>
  );
}

/** Le bouton secondaire suit un peu le pointeur (magnetic-button). */
export function HeroQuiet({ children }: { children: ReactNode }): React.JSX.Element {
  return (
    <MagneticButton strength={0.3} maxDistance={16}>
      {children}
    </MagneticButton>
  );
}

/* ─── Bande : ce qu'Esneo structure ──────────────────────────────────── */

/** Les rubriques du schéma d'extraction (lib/schema.ts, extractionSchema), en défilé (infinite-moving-cards). */
const RUBRICS = [
  { quote: 'Identité et contact', name: 'personalInfo', title: 'nom, titre, coordonnées' },
  { quote: 'Résumé professionnel', name: 'summary', title: '3 à 4 phrases, points clés en gras' },
  { quote: 'Expériences', name: 'experiences', title: 'poste, entreprise, dates, durées' },
  { quote: 'Formation', name: 'education', title: 'diplômes et années' },
  { quote: 'Compétences', name: 'skills', title: 'citées ou déduites, les clés étoilées' },
  { quote: 'Points forts', name: 'strengths', title: '4 à 5, au regard de la mission' },
] as const;

export function RubricMarquee(): React.JSX.Element {
  return (
    <section className="eg-marquee" aria-labelledby="eg-marquee-h">
      <div className="eg-wrap eg-marquee__head">
        <h2 id="eg-marquee-h" className="eg-marquee__title">
          {fr('Ce qu’Esneo structure dans chaque CV')}
        </h2>
        <p className="eg-marquee__sub">{fr('Six rubriques, rédigées dans la langue du CV.')}</p>
      </div>
      <InfiniteMovingCards items={RUBRICS.map((r) => ({ ...r, title: fr(r.title) }))} speed="slow" className="eg-marquee__track" />
    </section>
  );
}

/* ─── Fiabilité ───────────────────────────────────────────────────────── */

const CLAIMS = [
  { title: 'Des statuts visibles', description: 'Extraction, analyse, génération : chaque traitement dit où il en est.' },
  {
    title: 'Aucun doublon lancé en silence',
    description: 'Tant qu’un traitement tourne, son bouton reste bloqué ; après un rechargement, c’est le même qui continue.',
  },
  { title: 'Des erreurs avec leur cause', description: 'Un échec s’affiche avec sa raison et un bouton pour réessayer. Le CV d’origine reste intact.' },
  { title: 'Rien ne part sans relecture', description: 'CV retravaillé et e-mails restent des brouillons jusqu’à votre validation.' },
];

/** Les quatre engagements : la carte survolée s'éclaire, le halo glisse de l'une à l'autre (card-hover-effect). */
export function TrustClaims(): React.JSX.Element {
  return (
    <HoverEffect
      items={CLAIMS.map((c) => ({ title: c.title, description: fr(c.description), link: '' }))}
      className="eg-claims md:grid-cols-2 lg:grid-cols-2 py-0"
    />
  );
}

/** La photo s'incline sous le pointeur (3d-card). */
export function TrustPhoto(): React.JSX.Element {
  return (
    <CardContainer containerClassName="eg-3d py-0 block" className="eg-3d__body block w-full">
      <CardBody className="eg-3d__card h-auto w-full">
        <figure className="eg-trust__photo">
          <CardItem translateZ={20} className="eg-3d__img w-full h-full">
            <Image
              src={PHOTOS.staffing.src}
              alt={PHOTOS.staffing.alt}
              width={PHOTOS.staffing.width}
              height={PHOTOS.staffing.height}
              sizes="(min-width: 60rem) 700px, 100vw"
            />
          </CardItem>
          <CardItem as="figcaption" translateZ={60} className="eg-credit">
            Photographie générée par IA, personnes fictives
          </CardItem>
        </figure>
      </CardBody>
    </CardContainer>
  );
}

/** La fenêtre de suivi dans un halo pastel qui respire (background-gradient). */
export function StatusHalo({ children }: { children: ReactNode }): React.JSX.Element {
  return (
    <BackgroundGradient containerClassName="eg-bg-grad" className="eg-bg-grad__in">
      {children}
    </BackgroundGradient>
  );
}

/* ─── Vos données ─────────────────────────────────────────────────────── */

type Fact = { lead: string; body: ReactNode; header?: ReactNode };

/** Le modèle par défaut, expliqué au survol (tooltip-card). */
function ModelTerm(): React.JSX.Element {
  return (
    <Tooltip
      containerClassName="eg-tip"
      content={
        <span className="eg-tip__card">
          <b>GPT-6 Luna (OpenAI)</b>
          {fr(
            ' : le modèle par défaut d’Esneo pour l’extraction, l’analyse et la rédaction. Inférence en Europe, aucune conservation des données par le fournisseur. Esneo le règle tâche par tâche.',
          )}
        </span>
      }
    >
      <span className="eg-tip__term">GPT-6 Luna (OpenAI)</span>
    </Tooltip>
  );
}

/** Les rôles tels que les nomme l'app (`app/settings/team/page.tsx`). */
const ROLE_ITEMS = [
  { value: 'org:member', label: 'Membre' },
  { value: 'org:admin', label: 'Admin' },
];

/**
 * En-tête de « Des droits par rôle » : le panneau « Membres » de la page Équipe,
 * vu par un administrateur (seuls les administrateurs y accèdent). Sa propre
 * rangée porte le badge « Admin » et « Vous » ; les autres, le sélecteur de rôle
 * et la corbeille. Décoratif : rien n'est focusable ni cliquable.
 */
function RolesPeek(): React.JSX.Element {
  const others = [
    { name: 'Tom Duval', email: 'tom@esn.fr', role: 'org:member' },
    { name: 'Inès Bah', email: 'ines@esn.fr', role: 'org:admin' },
  ];
  return (
    <div className="eg-peek" aria-hidden inert>
      <Panel className="eg-peek__panel">
        <PanelHeader icon={Users} title="Membres" count={3} />
        <PanelBody padded={false}>
          <ul className="divide-y divide-(--glass-line)">
            <li className="flex items-center gap-3 px-4 py-3">
              <InitialsAvatar name="Léa Roy" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">Léa Roy</p>
                <p className="truncate text-xs text-muted-foreground">lea@esn.fr</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="gap-1 border-border bg-panel-soft text-foreground">
                  <Crown aria-hidden />
                  Admin
                </Badge>
                <Badge variant="outline" className="text-muted-foreground">
                  Vous
                </Badge>
              </div>
            </li>
            {others.map((m) => (
              <li key={m.email} className="flex items-center gap-3 px-4 py-3">
                <InitialsAvatar name={m.name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{m.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{m.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Select value={m.role} items={ROLE_ITEMS}>
                    <SelectTrigger className="eg-peek__select h-7 w-28 text-xs" tabIndex={-1}>
                      <SelectValue />
                    </SelectTrigger>
                  </Select>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="eg-peek__trash h-7 w-7 text-muted-foreground"
                    tabIndex={-1}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </PanelBody>
      </Panel>
    </div>
  );
}

/**
 * En-tête de « Supprimer, vraiment » : le dialogue de confirmation de la fiche CV
 * (`DeleteCandidateDialog`, `app/review/[id]/page.tsx`), posé tel quel, statique.
 * Au survol de la carte, le bouton « Supprimer » prend son état de survol.
 */
function DeletePeek(): React.JSX.Element {
  return (
    <div className="eg-peek eg-peek--delete" aria-hidden inert>
      <div
        className="eg-peek__dialog group/alert-dialog-content grid w-full gap-4 rounded-2xl bg-popover p-4 shadow-(--panel-shadow)"
        data-size="default"
      >
        <AlertDialogHeader className="place-items-start text-left">
          <p className="text-base font-medium text-foreground">{fr('Supprimer ce CV ?')}</p>
          <p className="text-sm text-pretty text-muted-foreground">
            {fr('Cette action est irréversible. Le CV et toutes ses données seront définitivement supprimés.')}
          </p>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-row justify-end">
          <Button variant="outline" tabIndex={-1}>
            Annuler
          </Button>
          <Button variant="danger" className="eg-peek__danger" tabIndex={-1}>
            Supprimer
          </Button>
        </AlertDialogFooter>
      </div>
    </div>
  );
}

const FACTS: ReadonlyArray<Fact> = [
  {
    lead: 'Un espace par organisation.',
    body: fr(
      'Fiches, missions et positionnements sont rattachés à votre organisation. Les CV d’origine sont rangés dans un stockage privé, lisible par votre seule équipe.',
    ),
    header: <EvervaultCard text="Privé" className="eg-vault" />,
  },
  {
    lead: 'Des droits par rôle.',
    body: fr('Administrateur ou membre. Gérer l’équipe et les réglages de l’organisation reste réservé aux administrateurs.'),
    header: <RolesPeek />,
  },
  {
    lead: 'Le chemin vers l’IA.',
    body: (
      <>
        {fr('Pour l’extraction, l’analyse et la rédaction, le CV est envoyé à ')}
        <ModelTerm />
        {fr(', via la passerelle de Vercel, avec inférence en Europe et sans conservation des données par le fournisseur. C’est le modèle par défaut ; Esneo le règle tâche par tâche.')}
      </>
    ),
    header: (
      <div className="eg-map-wrap" aria-hidden>
        <WorldMap dots={[{ start: { lat: 48.86, lng: 2.35, label: 'Paris' }, end: { lat: 48.86, lng: 2.35 } }]} />
      </div>
    ),
  },
  {
    lead: 'Supprimer, vraiment.',
    body: fr('Vous supprimez une fiche quand vous voulez, y compris le PDF d’origine et tous ses positionnements.'),
    header: <DeletePeek />,
  },
];

/** Les quatre faits : grille (bento-grid), titres déchiffrés à l'apparition (encrypted-text),
 * un fil lumineux qui descend au défilement (tracing-beam), la carte « Privé » (evervault-card)
 * et la carte du monde (world-map). */
export function FactsBoard(): React.JSX.Element {
  return (
    <TracingBeam className="eg-beam max-w-none">
      <BentoGrid className="eg-factgrid max-w-none gap-4 md:auto-rows-auto md:grid-cols-2">
        {FACTS.map((f) => (
          <BentoGridItem
            key={f.lead}
            className="eg-factcard border-transparent bg-transparent p-6 shadow-none hover:shadow-none"
            header={f.header}
            title={<EncryptedText text={fr(f.lead)} className="eg-factcard__lead" encryptedClassName="eg-factcard__enc" revealDelayMs={28} flipDelayMs={40} />}
            description={<span className="eg-factcard__body">{f.body}</span>}
          />
        ))}
      </BentoGrid>
    </TracingBeam>
  );
}

/* ─── Pied de page ────────────────────────────────────────────────────── */

const DOCK = [
  { title: 'Fonctionnement', icon: <Workflow aria-hidden />, href: '#fonctionnement' },
  { title: 'Fiabilité', icon: <ShieldCheck aria-hidden />, href: '#fiabilite' },
  { title: 'Vos données', icon: <Database aria-hidden />, href: '#donnees' },
  { title: 'Questions', icon: <MessageCircleQuestion aria-hidden />, href: '#questions' },
];

/** Les quatre sections en dock (floating-dock), grossissant sous le pointeur. */
export function FooterDock(): React.JSX.Element {
  return (
    <div className="eg-dock">
      <FloatingDock items={DOCK} desktopClassName="eg-dock__desk bg-transparent" mobileClassName="eg-dock__mob" />
    </div>
  );
}

/** Des étincelles azur derrière le mot-symbole géant (sparkles). */
export function FooterSparkles(): React.JSX.Element {
  return (
    <SparklesCore id="eg-sparkles" className="eg-sparkles" background="transparent" minSize={0.5} maxSize={1.3} particleDensity={40} particleColor="#3266e4" speed={0.8} fpsLimit={30} />
  );
}
