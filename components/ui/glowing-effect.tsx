'use client';

import { memo, useCallback, useEffect, useRef } from 'react';
import { animate, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

/**
 * Aceternity « Glowing Effect » (ui.aceternity.com/components/glowing-effect),
 * installé par le registre @aceternity puis adapté à Esneo :
 * - le dégradé vient d'un jeton CSS (`gradient`, par défaut var(--glow-gradient)
 *   posé par le parent), jamais d'une couleur en dur ;
 * - plus de `background-attachment: fixed` : le cône est centré sur l'élément ;
 * - `inset` place l'anneau à l'intérieur du bord quand le parent rogne
 *   (overflow hidden), 0 par défaut ; l'original le posait dehors ;
 * - l'effet s'éteint en mouvement réduit, et plus de bordure Tailwind quand
 *   il est inactif.
 */
interface GlowingEffectProps {
  blur?: number;
  inactiveZone?: number;
  proximity?: number;
  spread?: number;
  gradient?: string;
  glow?: boolean;
  className?: string;
  disabled?: boolean;
  movementDuration?: number;
  borderWidth?: number;
  /** Décalage de l'anneau par rapport au bord du parent, en px (négatif = dehors). */
  inset?: number;
}

/**
 * Écrit --active seulement quand il change : une écriture de style entre deux
 * lectures de getBoundingClientRect (une par tuile) force un recalcul.
 */
function setActive(element: HTMLElement, last: { current: string }, value: '0' | '1'): void {
  if (last.current === value) return;
  last.current = value;
  element.style.setProperty('--active', value);
}

const GlowingEffect = memo(
  ({
    blur = 0,
    inactiveZone = 0.7,
    proximity = 0,
    spread = 20,
    gradient = 'var(--glow-gradient)',
    glow = false,
    className,
    movementDuration = 2,
    borderWidth = 1,
    inset = 0,
    disabled = false,
  }: GlowingEffectProps) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const lastPosition = useRef({ x: 0, y: 0 });
    const seenPointer = useRef(false);
    const activeRef = useRef('0');
    const animationFrameRef = useRef<number>(0);
    const reduced = useReducedMotion();
    const off = disabled || reduced === true;

    const handleMove = useCallback(
      (e?: MouseEvent | { x: number; y: number }) => {
        if (!containerRef.current) return;
        // Au défilement, sans pointeur encore vu (écran tactile, page juste
        // ouverte), il n'y a rien à suivre.
        if (e) seenPointer.current = true;
        else if (!seenPointer.current) return;

        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current);
        }

        animationFrameRef.current = requestAnimationFrame(() => {
          const element = containerRef.current;
          if (!element) return;

          const { left, top, width, height } = element.getBoundingClientRect();
          const mouseX = e?.x ?? lastPosition.current.x;
          const mouseY = e?.y ?? lastPosition.current.y;

          if (e) {
            lastPosition.current = { x: mouseX, y: mouseY };
          }

          const center = [left + width * 0.5, top + height * 0.5];
          const distanceFromCenter = Math.hypot(mouseX - center[0], mouseY - center[1]);
          const inactiveRadius = 0.5 * Math.min(width, height) * inactiveZone;

          if (distanceFromCenter < inactiveRadius) {
            setActive(element, activeRef, '0');
            return;
          }

          const isActive =
            mouseX > left - proximity &&
            mouseX < left + width + proximity &&
            mouseY > top - proximity &&
            mouseY < top + height + proximity;

          setActive(element, activeRef, isActive ? '1' : '0');

          if (!isActive) return;

          const currentAngle = parseFloat(element.style.getPropertyValue('--start')) || 0;
          const targetAngle = (180 * Math.atan2(mouseY - center[1], mouseX - center[0])) / Math.PI + 90;

          const angleDiff = ((targetAngle - currentAngle + 180) % 360) - 180;
          const newAngle = currentAngle + angleDiff;

          animate(currentAngle, newAngle, {
            duration: movementDuration,
            ease: [0.16, 1, 0.3, 1],
            onUpdate: (value) => {
              element.style.setProperty('--start', String(value));
            },
          });
        });
      },
      [inactiveZone, proximity, movementDuration],
    );

    // Esneo (quick-261207-roq) : chaque tuile écoutait le défilement et le
    // pointeur de toute la page, et relisait sa position à chaque événement,
    // même loin de l'écran. Elle n'écoute plus que lorsqu'elle est près de
    // l'écran (à la marge de proximité près).
    useEffect(() => {
      const element = containerRef.current;
      if (off || !element) return;

      const handleScroll = () => handleMove();
      const handlePointerMove = (e: PointerEvent) => handleMove(e);
      let listening = false;
      const listen = (on: boolean) => {
        if (on === listening) return;
        listening = on;
        if (on) {
          window.addEventListener('scroll', handleScroll, { passive: true });
          document.body.addEventListener('pointermove', handlePointerMove, { passive: true });
        } else {
          window.removeEventListener('scroll', handleScroll);
          document.body.removeEventListener('pointermove', handlePointerMove);
          if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
          setActive(element, activeRef, '0');
        }
      };

      const io = new IntersectionObserver(([entry]) => listen(entry.isIntersecting), {
        rootMargin: `${proximity + 32}px`,
      });
      io.observe(element);

      return () => {
        io.disconnect();
        listen(false);
      };
    }, [handleMove, off, proximity]);

    if (off) return null;

    return (
      <div
        ref={containerRef}
        aria-hidden
        style={
          {
            '--blur': `${blur}px`,
            '--spread': spread,
            '--start': '0',
            '--active': '0',
            '--glowingeffect-border-width': `${borderWidth}px`,
            '--glowingeffect-inset': `${inset}px`,
            '--gradient': gradient,
          } as React.CSSProperties
        }
        className={cn(
          'pointer-events-none absolute inset-0 rounded-[inherit] opacity-100 transition-opacity',
          glow && 'opacity-100',
          blur > 0 && 'blur-[var(--blur)]',
          className,
        )}
      >
        <div
          className={cn(
            'glow',
            'rounded-[inherit]',
            'after:content-[""] after:rounded-[inherit] after:absolute after:inset-[var(--glowingeffect-inset)]',
            'after:[border:var(--glowingeffect-border-width)_solid_transparent]',
            'after:[background:var(--gradient)]',
            'after:opacity-[var(--active)] after:transition-opacity after:duration-300',
            'after:[mask-clip:padding-box,border-box]',
            'after:[mask-composite:intersect]',
            'after:[mask-image:linear-gradient(#0000,#0000),conic-gradient(from_calc((var(--start)-var(--spread))*1deg),#00000000_0deg,#fff,#00000000_calc(var(--spread)*2deg))]',
          )}
        />
      </div>
    );
  },
);

GlowingEffect.displayName = 'GlowingEffect';

export { GlowingEffect };
