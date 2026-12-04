'use client';

import { useEffect, useRef, useState } from 'react';

/** `cubic-bezier(0.16, 1, 0.3, 1)` approché : part vite, se pose doucement. */
const easeOut = (t: number): number => 1 - Math.pow(1 - t, 3);

/**
 * Un chiffre qui roule vers sa nouvelle valeur (r33, la tuile « Score » de la
 * landing dans l'établi) : au montage il est posé tel quel ; quand la valeur
 * change ensuite (une réanalyse), il compte de l'ancienne à la nouvelle, et un
 * score qui arrive après le montage compte depuis 0, en `duration` ms, à la
 * courbe de l'établi. En mouvement réduit,
 * il saute. Rendu en `tabular-nums` par l'appelant pour que rien ne bouge
 * autour.
 */
export function useRollingNumber(target: number | null | undefined, duration = 500): number | null {
  /** La valeur intermédiaire pendant le roulement ; `null` au repos (on rend la cible). */
  const [rolling, setRolling] = useState<number | null>(null);
  const from = useRef<number | null>(target ?? null);
  const frame = useRef(0);
  const mounted = useRef(false);

  useEffect(() => {
    const to = target ?? null;
    // Un score qui arrive après le montage (« — » puis 84) roule depuis 0, comme sur la landing.
    const start = from.current ?? (mounted.current && to !== null ? 0 : null);
    mounted.current = true;
    window.cancelAnimationFrame(frame.current);
    if (to === null || start === null || start === to || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      from.current = to;
      return;
    }
    // L'origine est le premier temps de frame (l'horloge de performance.now() peut
    // le précéder d'une fraction : la progression partait sous zéro).
    let t0: number | null = null;
    const tick = (now: number): void => {
      if (t0 === null) t0 = now;
      const p = Math.min(1, Math.max(0, (now - t0) / duration));
      if (p < 1) {
        setRolling(Math.round(start + (to - start) * easeOut(p)));
        frame.current = window.requestAnimationFrame(tick);
      } else {
        from.current = to;
        setRolling(null);
      }
    };
    frame.current = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame.current);
  }, [target, duration]);

  return rolling ?? target ?? null;
}
