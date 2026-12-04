'use client';

import { useLayoutEffect, useRef, type RefObject } from 'react';

const ATTR = 'data-flip-key';

/**
 * Reclassement animé (r33, la scène 03 de la landing dans l'établi) : quand
 * l'ordre des lignes change (un score arrive, une réanalyse), chaque ligne
 * qui a bougé part de son ancienne place et glisse vers la nouvelle
 * (FLIP : mesure avant, mesure après, `transform` seul, 220 ms à la courbe de
 * l'établi). Les lignes portent `data-flip-key` ; passer la liste des clés
 * dans l'ordre rendu pour relancer la mesure à chaque changement. Rien en
 * mouvement réduit ; une ligne nouvelle ou retirée ne bouge pas.
 */
export function useFlipRows<T extends HTMLElement>(container: RefObject<T | null>, keys: readonly string[]): void {
  const tops = useRef<Map<string, number>>(new Map());
  const order = keys.join('\u0000');

  useLayoutEffect(() => {
    const root = container.current;
    if (!root) return;
    const rows = Array.from(root.querySelectorAll<HTMLElement>(`[${ATTR}]`));
    const next = new Map<string, number>();
    for (const row of rows) {
      const key = row.getAttribute(ATTR);
      if (key) next.set(key, row.getBoundingClientRect().top);
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const prev = tops.current;
    tops.current = next;
    if (reduce || prev.size === 0) return;

    const moved: Array<{ row: HTMLElement; dy: number }> = [];
    for (const row of rows) {
      const key = row.getAttribute(ATTR);
      if (!key) continue;
      const before = prev.get(key);
      const after = next.get(key);
      if (before === undefined || after === undefined) continue;
      const dy = before - after;
      if (Math.abs(dy) >= 1) moved.push({ row, dy });
    }
    if (moved.length === 0) return;

    for (const { row, dy } of moved) {
      row.style.transition = 'none';
      row.style.transform = `translateY(${dy}px)`;
      row.style.willChange = 'transform';
    }
    // Une mesure force la mise en page avec la position de départ, puis la ligne glisse.
    void root.getBoundingClientRect();
    for (const { row } of moved) {
      row.style.transition = 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)';
      row.style.transform = '';
      const done = (): void => {
        row.style.transition = '';
        row.style.willChange = '';
        row.removeEventListener('transitionend', done);
      };
      row.addEventListener('transitionend', done);
    }
  }, [container, order]);
}
