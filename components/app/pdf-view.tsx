'use client';

import dynamic from 'next/dynamic';

/**
 * Aperçu PDF sans clignotement (`PdfPages`), chargé côté client seulement :
 * pdf.js n'a pas de sens au rendu serveur et pèse ~500 Ko gzip, hors du bundle initial.
 */
export const PdfView = dynamic(() => import('./pdf-pages').then((m) => m.PdfPages), {
  ssr: false,
  loading: () => <div className="aspect-[1/1.4142] w-full animate-pulse rounded-sm bg-muted/60" />,
});
