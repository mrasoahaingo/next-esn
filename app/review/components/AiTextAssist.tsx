'use client';

/* Hallmark · component: assisted-text-field · genre: modern-minimal · design-system: DESIGN.md (« L'établi », Verre doux)
 * states: default · hover · focus · active · disabled · loading · error · success
 * IA : filet + voile azur (`field-ai`), bande « Version IA » ; original : champ nu, bande « Version d'origine »
 */

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, Sparkles, SpellCheck, WandSparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Spinner } from '@/components/ui/spinner';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useRewriteCvText } from '@/lib/queries';
import { useCvTextOriginalsStore, type CvTextSide } from '@/lib/stores/cv-text-originals.store';
import type { CvTextRewriteKind, CvTextRewriteMode } from '@/lib/services/cv-text-rewrite.service';
import { cn } from '@/lib/utils';

// ─── Contexte : seul le formulaire de relecture du CV active les boutons spark ──
// Les sections (PersonalInfo, Summary…) servent aussi au CV adapté du positionnement :
// sans fournisseur, CvTextAssist rend le champ seul.

const CvTextAssistContext = createContext<{ candidateId: string } | null>(null);

export function CvTextAssistProvider({
  candidateId,
  children,
}: {
  candidateId: string;
  children: ReactNode;
}): React.JSX.Element {
  return <CvTextAssistContext.Provider value={{ candidateId }}>{children}</CvTextAssistContext.Provider>;
}

/** Ce que le champ place lui-même : le bouton, la bande sous le champ, la classe du contrôle. */
export type CvTextAssistParts = {
  /** Bouton spark (menu Corriger / Reformuler), à placer dans la ligne du libellé. */
  spark: ReactNode;
  /** Bande sous le champ : version affichée, bascule IA / Original, état de la demande. */
  status: ReactNode;
  /** `field-ai` quand la version IA est affichée. */
  controlClassName: string;
  /** Une demande est en cours sur ce champ (`aria-busy` du contrôle). */
  busy: boolean;
};

const NO_ASSIST: CvTextAssistParts = { spark: null, status: null, controlClassName: '', busy: false };

interface CvTextAssistProps {
  /** Chemin du champ dans le CV (`summary`, `experiences.2.description.1`…) : clé des versions. */
  fieldKey: string;
  kind: CvTextRewriteKind;
  value: string | undefined;
  onChange: (value: string) => void;
  /** Nom du champ pour les libellés accessibles (« Titre », « Mission 2 »…). */
  label: string;
  /** `xs` dans une ligne de libellé, `sm` à côté d'un bouton `icon-sm`. */
  sparkSize?: 'xs' | 'sm';
  sparkClassName?: string;
  children: (parts: CvTextAssistParts) => ReactNode;
}

export function CvTextAssist({ children, ...props }: CvTextAssistProps): React.JSX.Element {
  const ctx = useContext(CvTextAssistContext);
  if (!ctx) return <>{children(NO_ASSIST)}</>;
  return <CvTextAssistInner {...props} candidateId={ctx.candidateId} render={children} />;
}

// ─── Libellés ────────────────────────────────────────────────────────────────

const MODE_NOUN: Record<CvTextRewriteMode, string> = { correct: 'Correction', rephrase: 'Reformulation' };
const MODE_PAST: Record<CvTextRewriteMode, string> = { correct: 'corrigée', rephrase: 'reformulée' };
const NOOP_TEXT: Record<CvTextRewriteMode, string> = {
  correct: 'Aucune faute trouvée.',
  rephrase: 'Déjà bien formulé : texte inchangé.',
};

/** Retour d'une demande, lié au texte du champ : il s'efface dès que le texte change. */
type Notice =
  | { kind: 'noop'; mode: CvTextRewriteMode; value: string }
  | { kind: 'stale'; mode: CvTextRewriteMode; value: string }
  | { kind: 'error'; mode: CvTextRewriteMode; value: string; message: string };

function CvTextAssistInner({
  candidateId,
  fieldKey,
  kind,
  value,
  onChange,
  label,
  sparkSize = 'xs',
  sparkClassName,
  render,
}: Omit<CvTextAssistProps, 'children'> & {
  candidateId: string;
  render: (parts: CvTextAssistParts) => ReactNode;
}): React.JSX.Element {
  const rewrite = useRewriteCvText(candidateId);
  const entry = useCvTextOriginalsStore((s) => s.entries[fieldKey]);
  const applyRewrite = useCvTextOriginalsStore((s) => s.applyRewrite);
  const switchSide = useCvTextOriginalsStore((s) => s.switchSide);
  const [pendingMode, setPendingMode] = useState<CvTextRewriteMode | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  // La réponse arrive après coup : on lit la valeur et le onChange les plus récents,
  // pour ne pas écraser une saisie faite entre-temps ni réécrire un état périmé.
  const latest = useRef({ value, onChange });
  useEffect(() => {
    latest.current = { value, onChange };
  });

  const text = value ?? '';
  const hasText = text.trim().length > 0;
  const pending = rewrite.isPending;
  const visibleNotice = notice && notice.value === text && !pending ? notice : null;

  const run = (mode: CvTextRewriteMode) => {
    if (!hasText || pending) return;
    const sent = text;
    setNotice(null);
    setPendingMode(mode);
    rewrite.mutate(
      { mode, kind, text: sent },
      {
        onSuccess: (next) => {
          const current = latest.current.value ?? '';
          if (current !== sent) {
            setNotice({ kind: 'stale', mode, value: current });
          } else if (next === sent) {
            setNotice({ kind: 'noop', mode, value: sent });
          } else {
            // Succès silencieux (DESIGN.md § Mouvement) : le texte change, la bande dit « Version IA ».
            applyRewrite(fieldKey, { before: sent, result: next, mode });
            latest.current.onChange(next);
          }
        },
        onError: (error) => {
          setNotice({ kind: 'error', mode, value: latest.current.value ?? '', message: error.message });
        },
        onSettled: () => setPendingMode(null),
      },
    );
  };

  const show = (side: CvTextSide) => {
    const next = switchSide(fieldKey, side, text);
    if (next !== null) latest.current.onChange(next);
  };

  const buttonSize = sparkSize === 'sm' ? 'icon-sm' : 'icon-xs';
  const onAi = entry?.side === 'ai';

  const spark = (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size={buttonSize}
            disabled={pending}
            className={cn(
              'shrink-0 hover:text-primary aria-expanded:text-primary',
              onAi ? 'text-primary' : 'text-muted-foreground',
              sparkClassName,
            )}
            aria-label={pending ? `Réécriture en cours : ${label}` : `Corriger ou reformuler avec l’IA : ${label}`}
            title="Corriger ou reformuler avec l’IA"
          />
        }
      >
        {pending ? <Spinner aria-hidden className="size-3.5" /> : <Sparkles />}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem onClick={() => run('correct')} disabled={!hasText}>
          <SpellCheck />
          Corriger l’orthographe
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => run('rephrase')} disabled={!hasText}>
          <WandSparkles />
          Reformuler
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  // ─── Bande sous le champ : un seul message à la fois, à droite la bascule ──
  let message: ReactNode = null;
  if (pending && pendingMode) {
    message = (
      <span className="inline-flex items-center gap-1.5 text-primary">
        <Spinner aria-hidden className="size-3" />
        {MODE_NOUN[pendingMode]} en cours…
      </span>
    );
  } else if (visibleNotice?.kind === 'error') {
    message = (
      <span className="inline-flex flex-wrap items-center gap-x-1.5 text-destructive">
        {MODE_NOUN[visibleNotice.mode]} impossible : {visibleNotice.message}
        <Button
          type="button"
          variant="link"
          size="xs"
          className="h-auto px-0 text-xs text-destructive underline"
          onClick={() => run(visibleNotice.mode)}
        >
          Réessayer
        </Button>
      </span>
    );
  } else if (visibleNotice?.kind === 'noop') {
    message = (
      <span className="inline-flex items-center gap-1.5">
        <Check aria-hidden className="size-3 text-success" />
        {NOOP_TEXT[visibleNotice.mode]}
      </span>
    );
  } else if (visibleNotice?.kind === 'stale') {
    message = <span>Texte modifié entre-temps : proposition de l’IA ignorée.</span>;
  } else if (entry) {
    const retouched = text !== (onAi ? entry.ai : entry.original);
    message = onAi ? (
      <span className="inline-flex items-center gap-1.5">
        <Sparkles aria-hidden className="size-3 text-primary" />
        <span className="font-medium text-primary">Version IA</span>
        <span>
          · {MODE_PAST[entry.mode]}
          {retouched ? ' · retouchée' : ''}
        </span>
      </span>
    ) : (
      <span>
        <span className="font-medium text-foreground">Version d’origine</span>
        {retouched ? ' · retouchée' : ''}
      </span>
    );
  }

  const status =
    message || entry ? (
      <div
        className="flex min-h-6 flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground animate-in fade-in-0 duration-150 motion-reduce:animate-none"
        aria-live="polite"
      >
        {message ?? <span />}
        {entry ? (
          <ToggleGroup
            variant="outline"
            size="sm"
            spacing={0}
            value={[entry.side]}
            onValueChange={(v: unknown[]) => {
              const side = v[0];
              if (side === 'original' || side === 'ai') show(side);
            }}
            disabled={pending}
            aria-label={`Version affichée : ${label}`}
            className="bg-field"
          >
            <ToggleGroupItem
              value="original"
              className="h-6 px-2 text-xs aria-pressed:bg-muted aria-pressed:text-foreground"
            >
              Original
            </ToggleGroupItem>
            <ToggleGroupItem
              value="ai"
              className="h-6 gap-1 px-2 text-xs aria-pressed:bg-primary/10 aria-pressed:text-primary"
            >
              <Sparkles aria-hidden className="size-3" />
              IA
            </ToggleGroupItem>
          </ToggleGroup>
        ) : null}
      </div>
    ) : null;

  return <>{render({ spark, status, controlClassName: onAi ? 'field-ai' : '', busy: pending })}</>;
}
