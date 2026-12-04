'use client';

import type { HTMLAttributes, MouseEvent, ReactNode } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { cn } from '@/lib/utils';

/** Balises possibles pour l'enveloppe, déclarées hors rendu (react-hooks/static-components). */
const TAGS = { section: motion.section, article: motion.article, div: motion.div } as const;
type WobbleTag = keyof typeof TAGS;

/**
 * Aceternity « Wobble Card » (ui.aceternity.com/components/wobble-card),
 * installé par le registre @aceternity puis adapté à Esneo : la carte suit le
 * pointeur, son contenu part en sens inverse et grandit un peu (parallaxe).
 * L'original posait un fond indigo, un bruit et une ombre en dur et relançait
 * un rendu React à chaque mouvement ; ici l'habillage reste aux classes du
 * parent (containerClassName, className), les positions sont des motion
 * values à ressort (transform seulement, aucun rendu), `as` choisit la balise
 * (article) et tout est inerte en mouvement réduit.
 */
type WobbleCardProps = {
  as?: WobbleTag;
  children: ReactNode;
  containerClassName?: string;
  className?: string;
  /** Diviseur du déplacement du pointeur (plus grand = plus discret). */
  strength?: number;
  scale?: number;
} & Pick<HTMLAttributes<HTMLElement>, 'id' | 'role' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'>;

const SPRING = { stiffness: 320, damping: 32, mass: 0.6 };

export function WobbleCard({
  as,
  children,
  containerClassName,
  className,
  strength = 24,
  scale = 1.03,
  ...props
}: WobbleCardProps): React.JSX.Element {
  const reduced = useReducedMotion();
  const Tag = TAGS[as ?? 'section'] as typeof motion.section;
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const over = useMotionValue(0);
  const sx = useSpring(x, SPRING);
  const sy = useSpring(y, SPRING);
  const sOver = useSpring(over, SPRING);
  const ix = useTransform(sx, (v) => -v);
  const iy = useTransform(sy, (v) => -v);
  const iScale = useTransform(sOver, [0, 1], [1, scale]);

  const onMove = (event: MouseEvent<HTMLElement>): void => {
    const rect = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - (rect.left + rect.width / 2)) / strength);
    y.set((event.clientY - (rect.top + rect.height / 2)) / strength);
  };
  const onLeave = (): void => {
    x.set(0);
    y.set(0);
    over.set(0);
  };

  const live = reduced !== true;
  return (
    <Tag
      {...props}
      className={cn('eg-wobble', containerClassName)}
      style={live ? { x: sx, y: sy } : undefined}
      onMouseMove={live ? onMove : undefined}
      onMouseEnter={live ? () => over.set(1) : undefined}
      onMouseLeave={live ? onLeave : undefined}
    >
      <motion.div className={cn('eg-wobble__inner', className)} style={live ? { x: ix, y: iy, scale: iScale } : undefined}>
        {children}
      </motion.div>
    </Tag>
  );
}
