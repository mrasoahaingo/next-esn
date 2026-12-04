'use client';

import { useId, useState, type DragEvent } from 'react';
import { FileText, Upload } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { formatFileSize } from '@/lib/utils/format';
import { cn } from '@/lib/utils';

const ACCEPTED_TYPES = '.pdf,.docx,.doc';

/** Un mot qui change monte en fondu (220 ms, transform et opacité) ; rien en mouvement réduit. */
const RISE = 'animate-in fade-in slide-in-from-bottom-1 duration-200 ease-out motion-reduce:animate-none';
const EASE = 'ease-[cubic-bezier(0.16,1,0.3,1)]';

type Phase = 'idle' | 'uploading' | 'creating';

/**
 * Où en est l'envoi : rien ; le fichier part (jauge) ; le serveur crée la fiche
 * (la jauge est pleine, la réponse n'est pas encore là, ou elle vient d'arriver
 * et la page s'ouvre).
 */
function uploadPhase(isUploading: boolean, progress: number | null | undefined): Phase {
  if (!isUploading && progress !== 1) return 'idle';
  return (progress ?? 0) >= 1 ? 'creating' : 'uploading';
}

const PHASE_WORD: Record<Exclude<Phase, 'idle'>, string> = {
  uploading: 'Envoi…',
  creating: 'Création de la fiche…',
};

const BUTTON_WORD: Record<Phase, string> = {
  idle: 'Importer un CV',
  uploading: 'Envoi du CV…',
  creating: 'Création de la fiche…',
};

/** La taille du fichier : le nombre en mono, l'unité en sans (l'espace du mono est trop large). */
function FileSize({ bytes }: { bytes: number }): React.JSX.Element {
  const [value, unit] = formatFileSize(bytes).split(' ');
  return (
    <span className="shrink-0 text-xs text-muted-foreground">
      <span className="font-mono tabular-nums">{value}</span>
      {unit ? ` ${unit}` : null}
    </span>
  );
}

export type CvDropzoneProps = {
  onFile: (file: File) => void;
  isUploading: boolean;
  /** Progression réelle de l'envoi (0–1), `null` au repos ; 1 tant que le serveur crée la fiche. */
  progress?: number | null;
  /** Le fichier en cours d'envoi, pour son nom et sa taille. */
  file?: File | null;
  /**
   * `button` : l'action de l'en-tête de page, un bouton qui accepte aussi le
   * glisser-déposer. `panel` : le panneau d'invitation du premier lancement.
   */
  variant?: 'button' | 'panel';
  /** Phrase complémentaire du panneau (mode démo, par exemple). */
  note?: string;
  className?: string;
};

/**
 * Zone de dépôt d'un CV (r34, « des scènes à l'établi » : la visite 01 de la
 * landing). La carte a sa taille dès le départ : vide, c'est la zone de dépôt
 * (contour pointillé, « Déposez un CV, PDF ou Word ») ; le fichier qui la
 * survole l'allume ; déposé ou choisi, la même carte devient la ligne du
 * fichier (icône, nom, taille) avec la jauge de l'envoi réel dessous, puis
 * « Création de la fiche… » jusqu'à l'ouverture de la fiche. Rien ne se remet
 * en page : les deux contenus partagent la même cellule.
 *
 * L'`input type="file"` reste dans le DOM (focus clavier, lecteurs d'écran) ;
 * le `label` est la surface visible et la cible du glisser-déposer.
 */
export function CvDropzone({
  onFile,
  isUploading,
  progress = null,
  file = null,
  variant = 'button',
  note,
  className,
}: CvDropzoneProps): React.JSX.Element {
  const inputId = useId();
  const [isDragging, setIsDragging] = useState(false);
  const phase = uploadPhase(isUploading, progress);
  const busy = phase !== 'idle';
  const ratio = Math.min(1, Math.max(0, progress ?? 0));

  const dragHandlers = {
    onDragOver: (e: DragEvent) => {
      e.preventDefault();
      if (!busy) setIsDragging(true);
    },
    onDragLeave: (e: DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const dropped = e.dataTransfer.files?.[0];
      if (dropped && !busy) onFile(dropped);
    },
  };

  const input = (
    <input
      id={inputId}
      type="file"
      accept={ACCEPTED_TYPES}
      className="sr-only"
      disabled={busy}
      onChange={(e) => {
        const chosen = e.target.files?.[0];
        if (chosen) onFile(chosen);
        e.target.value = '';
      }}
    />
  );

  if (variant === 'button') {
    return (
      <label
        htmlFor={inputId}
        aria-busy={busy || undefined}
        className={cn(
          buttonVariants({ variant: 'default', size: 'lg' }),
          `relative cursor-pointer overflow-hidden hover:bg-primary/90 active:translate-y-px transition-[background-color,box-shadow] duration-[120ms] ${EASE} motion-reduce:transition-none`,
          'has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50',
          'max-md:h-11 max-md:px-4',
          isDragging && 'ring-3 ring-ring/50',
          busy && 'pointer-events-none',
          className,
        )}
        {...dragHandlers}
      >
        {input}
        <Upload aria-hidden="true" />
        <span key={phase} className={cn('truncate', busy && RISE)}>
          {BUTTON_WORD[phase]}
        </span>
        {/* La jauge de l'envoi réel, fine, au bas du bouton, le temps de l'envoi */}
        <span
          aria-hidden
          className={cn(
            'pointer-events-none absolute inset-x-3 bottom-1 h-0.5 overflow-hidden rounded-full bg-primary-foreground/25 transition-opacity duration-[220ms] motion-reduce:transition-none',
            phase === 'uploading' ? 'opacity-100' : 'opacity-0',
          )}
        >
          <span
            className={`block h-full origin-left rounded-full bg-primary-foreground transition-transform duration-[220ms] ${EASE} motion-reduce:transition-none`}
            style={{ transform: `scaleX(${ratio})` }}
          />
        </span>
      </label>
    );
  }

  return (
    <Empty
      className={cn(
        'items-start rounded-xl border border-solid border-border bg-panel p-6 text-left shadow-sm md:p-10 dark:shadow-none',
        className,
      )}
    >
      <EmptyHeader className="max-w-md items-start text-left">
        <EmptyTitle className="text-lg font-semibold tracking-[-0.01em]">Importez votre premier CV.</EmptyTitle>
        <EmptyDescription>
          Déposez un fichier PDF ou Word ci-dessous. L&rsquo;extraction démarre aussitôt et vous ouvre la fiche du
          candidat.
          {note ? ` ${note}` : null}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent className="w-full max-w-xl items-stretch text-left">
        <label
          htmlFor={inputId}
          aria-busy={busy || undefined}
          className={cn(
            'relative grid min-h-16 cursor-pointer rounded-lg px-3 py-3 outline-none',
            'has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50',
            busy && 'cursor-default',
          )}
          {...dragHandlers}
        >
          {input}
          {/* Trois calques à la taille de la carte : le contour pointillé du dépôt, l'allumage au survol du fichier, le remplissage une fois le fichier posé. */}
          <span
            aria-hidden
            className={cn(
              'pointer-events-none absolute inset-0 rounded-[inherit] outline-1 -outline-offset-1 outline-dashed outline-border transition-opacity duration-[260ms] motion-reduce:transition-none',
              (isDragging || busy) && 'opacity-0',
            )}
          />
          <span
            aria-hidden
            className={cn(
              'pointer-events-none absolute inset-0 rounded-[inherit] bg-primary/5 outline-1 -outline-offset-1 outline-dashed outline-primary opacity-0 transition-opacity duration-[260ms] motion-reduce:transition-none',
              isDragging && !busy && 'opacity-100',
            )}
          />
          <span
            aria-hidden
            className={cn(
              'pointer-events-none absolute inset-0 rounded-[inherit] bg-muted/60 opacity-0 transition-opacity duration-[260ms] motion-reduce:transition-none',
              busy && 'opacity-100',
            )}
          />

          {/* Vide : la zone de dépôt. Les deux contenus partagent la même cellule de la grille. */}
          <span
            className={cn(
              'col-start-1 row-start-1 flex items-center gap-3 transition-[opacity,visibility] duration-[180ms] motion-reduce:transition-none',
              busy && 'invisible opacity-0',
            )}
            aria-hidden={busy || undefined}
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
              <Upload className="size-4" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1 text-sm text-foreground">
              Déposez un CV, PDF ou Word
              <span className="block text-xs text-muted-foreground">ou cliquez pour parcourir vos fichiers</span>
            </span>
            <span className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'pointer-events-none shrink-0')}>
              Parcourir
            </span>
          </span>

          {/* Posé : la ligne du fichier, à la même géométrie. */}
          <span
            className={cn(
              'col-start-1 row-start-1 flex items-center gap-3 transition-[opacity,visibility] duration-[180ms] motion-reduce:transition-none',
              !busy && 'invisible opacity-0',
            )}
            aria-hidden={!busy || undefined}
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
              <FileText className="size-4" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-foreground">{file?.name ?? 'CV'}</span>
              {busy ? (
                <span key={phase} className={cn('block text-xs text-muted-foreground', RISE)}>
                  {PHASE_WORD[phase]}
                </span>
              ) : null}
            </span>
            {file ? <FileSize bytes={file.size} /> : null}
          </span>

          {/* La jauge de l'envoi réel, sous la ligne, le temps de l'envoi (transform seul). */}
          <span
            aria-hidden
            className={cn(
              'pointer-events-none absolute inset-x-3 bottom-1.5 h-0.5 overflow-hidden rounded-full bg-border transition-opacity duration-[220ms] motion-reduce:transition-none',
              phase === 'uploading' ? 'opacity-100' : 'opacity-0',
            )}
          >
            <span
              className={`block h-full origin-left rounded-full bg-primary transition-transform duration-[220ms] ${EASE} motion-reduce:transition-none`}
              style={{ transform: `scaleX(${ratio})` }}
            />
          </span>
        </label>
      </EmptyContent>
    </Empty>
  );
}
