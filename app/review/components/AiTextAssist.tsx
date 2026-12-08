'use client';

import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import { Sparkles, SpellCheck, Undo2, WandSparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Spinner } from '@/components/ui/spinner';
import { useRewriteCvText } from '@/lib/queries';
import { useCvTextOriginalsStore } from '@/lib/stores/cv-text-originals.store';
import type { CvTextRewriteKind, CvTextRewriteMode } from '@/lib/services/cv-text-rewrite.service';
import { cn } from '@/lib/utils';

// ─── Contexte : seul le formulaire de relecture du CV active les boutons spark ──
// Les sections (PersonalInfo, Summary…) servent aussi au CV adapté du positionnement :
// sans fournisseur, AiTextAssist ne rend rien.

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

interface AiTextAssistProps {
  /** Chemin du champ dans le CV (`summary`, `experiences.2.description.1`…) : clé de l'original. */
  fieldKey: string;
  kind: CvTextRewriteKind;
  value: string | undefined;
  onChange: (value: string) => void;
  /** Nom du champ pour les libellés accessibles (« Titre », « Mission 2 »…). */
  label: string;
  /** `xs` dans une ligne de libellé, `sm` à côté d'un bouton `icon-sm`. */
  size?: 'xs' | 'sm';
  className?: string;
}

const MODE_LABELS: Record<CvTextRewriteMode, string> = {
  correct: 'Corriger',
  rephrase: 'Reformuler',
};

/**
 * Bouton spark d'un texte du CV : corriger ou reformuler par l'IA, puis restaurer l'original.
 * La proposition n'est appliquée que si le texte n'a pas bougé pendant l'appel.
 */
export function AiTextAssist(props: AiTextAssistProps): React.JSX.Element | null {
  const ctx = useContext(CvTextAssistContext);
  if (!ctx) return null;
  return <AiTextAssistInner {...props} candidateId={ctx.candidateId} />;
}

function AiTextAssistInner({
  candidateId,
  fieldKey,
  kind,
  value,
  onChange,
  label,
  size = 'xs',
  className,
}: AiTextAssistProps & { candidateId: string }): React.JSX.Element {
  const rewrite = useRewriteCvText(candidateId);
  const original = useCvTextOriginalsStore((s) => s.originals[fieldKey]);
  const remember = useCvTextOriginalsStore((s) => s.remember);
  const forget = useCvTextOriginalsStore((s) => s.forget);

  // La réponse arrive après coup : on lit la valeur et le onChange les plus récents,
  // pour ne pas écraser une saisie faite entre-temps ni réécrire un état périmé.
  const latest = useRef({ value, onChange });
  useEffect(() => {
    latest.current = { value, onChange };
  });

  const text = value ?? '';
  const hasText = text.trim().length > 0;
  const canRestore = original !== undefined && original !== text;
  const pending = rewrite.isPending;
  const buttonSize = size === 'sm' ? 'icon-sm' : 'icon-xs';

  const run = (mode: CvTextRewriteMode) => {
    if (!hasText || pending) return;
    const sent = text;
    rewrite.mutate(
      { mode, kind, text: sent },
      {
        onSuccess: (next) => {
          if ((latest.current.value ?? '') !== sent) {
            toast.info('Le texte a changé pendant la réécriture : proposition ignorée.');
            return;
          }
          if (next === sent) {
            toast.success(mode === 'correct' ? 'Aucune correction nécessaire.' : 'Texte déjà bien formulé.');
            return;
          }
          remember(fieldKey, sent);
          latest.current.onChange(next);
        },
        onError: (error) => {
          toast.error(`${MODE_LABELS[mode]} : échec. ${error.message}`, { duration: 8000 });
        },
      },
    );
  };

  const restore = () => {
    if (original === undefined) return;
    latest.current.onChange(original);
    forget(fieldKey);
  };

  return (
    <div className={cn('inline-flex shrink-0 items-center gap-0.5', className)}>
      {canRestore ? (
        <Button
          type="button"
          variant="ghost"
          size={buttonSize}
          onClick={restore}
          disabled={pending}
          className="text-muted-foreground hover:text-foreground"
          aria-label={`Restaurer l’original : ${label}`}
          title="Restaurer l’original"
        >
          <Undo2 />
        </Button>
      ) : null}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size={buttonSize}
              disabled={pending}
              aria-busy={pending || undefined}
              className={cn(canRestore ? 'text-primary' : 'text-muted-foreground', 'hover:text-primary')}
              aria-label={pending ? `Réécriture en cours : ${label}` : `Corriger ou reformuler : ${label}`}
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
          {original !== undefined ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={restore} disabled={!canRestore}>
                <Undo2 />
                Restaurer l’original
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
