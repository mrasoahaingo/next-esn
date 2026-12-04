'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight, Database, MessageCircleQuestion, ShieldCheck, Workflow } from 'lucide-react';
import { fr } from '@/components/site/fr';
import { PHOTOS } from '@/components/site/images';
import { AuthSwitch } from '@/components/landing/auth-switch';
import { AuroraBackground } from '@/components/ui/aurora-background';
import { BackgroundGradient } from '@/components/ui/background-gradient';
import { BentoGrid, BentoGridItem } from '@/components/ui/bento-grid';
import { CardBody, CardContainer, CardItem } from '@/components/ui/3d-card';
import { HoverEffect } from '@/components/ui/card-hover-effect';
import { CardStack } from '@/components/ui/card-stack';
import { Cover } from '@/components/ui/cover';
import { EncryptedText } from '@/components/ui/encrypted-text';
import { EvervaultCard } from '@/components/ui/evervault-card';
import { FlipWords } from '@/components/ui/flip-words';
import { FloatingDock } from '@/components/ui/floating-dock';
import { Highlight } from '@/components/ui/hero-highlight';
import { InfiniteMovingCards } from '@/components/ui/infinite-moving-cards';
import { LiquidGlass } from '@/components/ui/liquid-glass';
import { MagneticButton } from '@/components/ui/magnetic-button';
import { Meteors } from '@/components/ui/meteors';
import { Button as MovingBorderButton } from '@/components/ui/moving-border';
import { SparklesCore } from '@/components/ui/sparkles';
import { Spotlight } from '@/components/ui/spotlight';
import { StickyBanner } from '@/components/ui/sticky-banner';
import { TextGenerateEffect } from '@/components/ui/text-generate-effect';
import { Tooltip } from '@/components/ui/tooltip-card';
import { TracingBeam } from '@/components/ui/tracing-beam';
import { TypewriterEffectSmooth } from '@/components/ui/typewriter-effect';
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

/** Puce du héros : verre liquide (liquid-glass) et mots qui tournent (flip-words). */
export function HeroKicker(): React.JSX.Element {
  return (
    <LiquidGlass className="eg-kicker-glass" radius={20} bevelDepth={10} scale={24} aberration={2} frost={0.35} tint={0.6}>
      {/* Un div, pas un p : FlipWords rend un div (hydratation). */}
      <div className="eg-hero__kicker hero__kicker eg-hero__kicker--ace">
        Logiciel de positionnement pour
        <FlipWords words={['les ESN', 'les cabinets de recrutement', 'les chasseurs de têtes']} duration={2800} className="eg-flip" />
      </div>
    </LiquidGlass>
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

/** Bandeau « Bientôt » au sommet du héros, fermable, s'efface au défilement (sticky-banner). */
export function HeroBanner(): React.JSX.Element {
  return (
    <StickyBanner className="eg-banner" hideOnScroll>
      <p className="eg-banner__text">
        {fr('Bientôt : la prospection et le connecteur Claude (MCP).')} <a href="#bientot">Voir</a>
      </p>
    </StickyBanner>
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
      <h2 id="eg-marquee-h" className="eg-marquee__lead eg-wrap">
        {fr('Ce qu’Esneo structure dans chaque CV, dans la langue du CV.')}
      </h2>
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
  { title: 'Rien ne part sans relecture', description: 'CV adapté et e-mails restent des brouillons jusqu’à votre validation.' },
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

/* ─── Bientôt ─────────────────────────────────────────────────────────── */

const PROSPECTS = [
  { id: 0, name: 'Directrice des achats IT', designation: 'Assureur, La Défense', content: <span className="eg-mini-chip">À contacter</span> },
  { id: 1, name: 'Responsable delivery', designation: 'Banque de détail, Lyon', content: <span className="eg-mini-chip">Message prêt</span> },
  { id: 2, name: 'CTO', designation: 'Éditeur SaaS, Nantes', content: <span className="eg-mini-chip">À relire</span> },
];

/** Les prospects fictifs en pile qui tourne (card-stack). */
export function ProspectStack(): React.JSX.Element {
  return (
    <div className="eg-prospects" aria-hidden>
      <CardStack items={PROSPECTS.map((p) => ({ ...p, designation: fr(p.designation) }))} offset={8} scaleFactor={0.05} />
    </div>
  );
}

/** La question à l'assistant se tape sous les yeux (typewriter-effect). */
export function ClaudeAsk(): React.JSX.Element {
  return (
    <span className="eg-chat eg-chat--ask eg-chat--type">
      <TypewriterEffectSmooth
        words={[{ text: 'Positionnements' }, { text: 'de' }, { text: fr('Camille ?') }]}
        className="eg-type"
        cursorClassName="eg-type__cursor"
      />
    </span>
  );
}

/** Quelques météores azur traversent la carte (meteors). */
export function ClaudeMeteors(): React.JSX.Element {
  return <Meteors number={9} className="eg-meteor" />;
}

/* ─── Action finale ───────────────────────────────────────────────────── */

/** La section finale sous une aurore pastel (aurora-background). */
export function FinalAurora({ children }: { children: ReactNode }): React.JSX.Element {
  return (
    <AuroraBackground className="eg-aurora block h-auto bg-transparent" showRadialGradient={false}>
      {children}
    </AuroraBackground>
  );
}

/** « vos propres CV » sous un cache qui s'anime au survol (cover). */
export function FinalTitle(): React.JSX.Element {
  return (
    <>
      Essayez Esneo sur{' '}
      <span className="eg-cover">
        <Cover className="eg-cover__text">vos propres CV</Cover>
      </span>
      .
    </>
  );
}

/** Le bouton final, un point de lumière qui parcourt son bord (moving-border). */
export function FinalButton(): React.JSX.Element {
  const inner = 'eg-mb__in border-0 bg-transparent backdrop-blur-none text-base';
  const outer = 'eg-mb h-12 w-auto p-[2px] text-base';
  const dot = 'eg-mb__dot h-20 w-20 bg-[radial-gradient(var(--glow-azur)_40%,transparent_60%)]';
  return (
    <AuthSwitch
      signedOut={
        <MovingBorderButton as={Link} href="/sign-up" borderRadius="999px" duration={4000} containerClassName={outer} borderClassName={dot} className={inner}>
          Créer un compte
          <ArrowRight aria-hidden />
        </MovingBorderButton>
      }
      signedIn={
        <MovingBorderButton as={Link} href="/dashboard" borderRadius="999px" duration={4000} containerClassName={outer} borderClassName={dot} className={inner}>
          Ouvrir l’app
          <ArrowRight aria-hidden />
        </MovingBorderButton>
      }
    />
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
    <SparklesCore id="eg-sparkles" className="eg-sparkles" background="transparent" minSize={0.5} maxSize={1.3} particleDensity={40} particleColor="#3266e4" speed={0.8} />
  );
}
