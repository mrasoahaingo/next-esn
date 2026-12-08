'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import { cn } from '@/lib/utils';
import { pdfBytesEquivalent } from '@/lib/utils/pdf-bytes';

// Le worker doit être réglé dans le module qui rend <Document> (doc react-pdf).
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

/** Largeur de rendu arrondie : un petit changement de largeur (barre de défilement) ne redessine pas. */
const WIDTH_STEP = 120;

type Version = {
  id: number;
  /** Copie gardée pour comparer (pdf.js transfère `file.data` à son worker). */
  bytes: Uint8Array;
  file: { data: Uint8Array };
  numPages: number;
};

type Slot = 'a' | 'b';

export type PdfPagesProps = {
  /** URL blob du PDF. Les octets sont copiés tout de suite : l'URL peut être révoquée ensuite. */
  url: string;
  /** Nom accessible du document. */
  title: string;
  className?: string;
};

/**
 * Pages d'un PDF dessinées en canvas, sans clignotement : chaque nouvelle version est rendue
 * dans un emplacement caché, puis échangée avec celle affichée quand toutes ses pages sont prêtes.
 * Les deux emplacements restent montés (A/B), donc l'échange ne recrée aucun canvas et le
 * défilement du conteneur ne bouge pas. Une version équivalente (seules la date et l'ID changent)
 * est ignorée.
 */
export function PdfPages({ url, title, className }: PdfPagesProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [renderWidth, setRenderWidth] = useState(0);
  const [slots, setSlots] = useState<Record<Slot, Version | null>>({ a: null, b: null });
  const [front, setFront] = useState<Slot>('a');
  const [failed, setFailed] = useState(false);
  const nextId = useRef(0);
  const renderedPages = useRef<Map<number, Set<number>>>(new Map());

  const back: Slot = front === 'a' ? 'b' : 'a';
  const shown = slots[front];
  const pending = slots[back];

  // Largeur du conteneur, arrondie au pas supérieur ; le canvas est ensuite mis à 100 % en CSS.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      if (width > 0) setRenderWidth(Math.ceil(width / WIDTH_STEP) * WIDTH_STEP);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Nouvelle URL : lire les octets, ignorer une version équivalente, sinon la préparer derrière.
  const latest = useRef({ shown, pending, back });
  useEffect(() => {
    latest.current = { shown, pending, back };
  });
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      let bytes: Uint8Array;
      try {
        bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
      } catch {
        // URL déjà révoquée : une version plus récente arrive.
        return;
      }
      if (cancelled) return;
      const { shown: current, pending: preparing, back: target } = latest.current;
      if (preparing && pdfBytesEquivalent(preparing.bytes, bytes)) return;
      if (current && pdfBytesEquivalent(current.bytes, bytes)) {
        // Revenu à ce qui est affiché : abandonner la version en préparation.
        if (preparing) {
          renderedPages.current.delete(preparing.id);
          setSlots((s) => ({ ...s, [target]: null }));
        }
        return;
      }
      if (preparing) renderedPages.current.delete(preparing.id);
      const id = ++nextId.current;
      renderedPages.current.set(id, new Set());
      setSlots((s) => ({ ...s, [target]: { id, bytes, file: { data: bytes.slice() }, numPages: 0 } }));
    })();
    return () => {
      cancelled = true;
    };
  }, [url]);

  const swapWhenComplete = useCallback(
    (version: Version, slot: Slot) => {
      const done = renderedPages.current.get(version.id);
      if (!done || version.numPages === 0 || done.size < version.numPages) return;
      renderedPages.current.delete(version.id);
      setFailed(false);
      setFront(slot);
      // L'ancienne version n'est plus utile : libérer ses canvas.
      setSlots((s) => ({ ...s, [slot === 'a' ? 'b' : 'a']: null }));
    },
    [],
  );

  const renderSlot = (slot: Slot) => {
    const version = slots[slot];
    const isFront = slot === front;
    return (
      <div
        key={slot}
        aria-hidden={isFront ? undefined : true}
        className={cn(
          'flex flex-col gap-3',
          !isFront && 'pointer-events-none invisible absolute inset-x-0 top-0',
        )}
      >
        {version && renderWidth > 0 ? (
          <Document
            file={version.file}
            // Sans Suspense : sinon la version cachée qui charge masque aussi celle affichée
            // (React cache tout le bloc puis redessine les canvas), et une erreur remonterait à la page.
            suspense={false}
            loading={null}
            error={null}
            noData={null}
            className="contents"
            onLoadSuccess={({ numPages }) => {
              setSlots((s) =>
                s[slot]?.id === version.id ? { ...s, [slot]: { ...version, numPages } } : s,
              );
            }}
            onLoadError={(error) => {
              console.error('PDF preview render error:', error);
              setSlots((s) => (s[slot]?.id === version.id ? { ...s, [slot]: null } : s));
              if (!latest.current.shown) setFailed(true);
            }}
          >
            {Array.from({ length: version.numPages }, (_, index) => (
              <Page
                key={index + 1}
                pageNumber={index + 1}
                width={renderWidth}
                loading={null}
                renderTextLayer={false}
                renderAnnotationLayer={false}
                className="pdf-pages-page"
                onRenderSuccess={() => {
                  if (isFront) return;
                  renderedPages.current.get(version.id)?.add(index + 1);
                  swapWhenComplete(version, slot);
                }}
              />
            ))}
          </Document>
        ) : null}
      </div>
    );
  };

  return (
    <div
      ref={rootRef}
      role="document"
      aria-label={title}
      aria-busy={pending ? true : undefined}
      className={cn('pdf-pages relative', className)}
    >
      {renderSlot('a')}
      {renderSlot('b')}
      {!shown ? (
        failed ? (
          <p className="py-10 text-center text-sm text-muted-foreground">L’aperçu n’a pas pu être affiché.</p>
        ) : (
          <div className="aspect-[1/1.4142] w-full animate-pulse rounded-sm bg-muted/60" />
        )
      ) : null}
    </div>
  );
}
