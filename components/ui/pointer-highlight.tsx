'use client';

import { useEffect, useRef, useState, type ReactNode, type SVGProps } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

/** Balises possibles pour l'enveloppe, déclarées hors rendu (react-hooks/static-components). */
const TAGS = { div: motion.div, span: motion.span } as const;

/**
 * Aceternity « Pointer Highlight » (ui.aceternity.com/components/pointer-highlight),
 * installé par le registre @aceternity puis adapté à Esneo : un cadre se trace
 * autour d'un mot quand il entre à l'écran, un curseur se pose à son coin.
 * Ajouts : `as` (span, pour vivre dans un titre sans div), classes eg-ph__*
 * stylées par jetons dans landing.css (plus de couleurs Tailwind), lecture
 * unique (viewport once), durées et courbe du système, et en mouvement réduit
 * le cadre est posé d'emblée.
 */
export function PointerHighlight({
  children,
  as = 'div',
  rectangleClassName,
  pointerClassName,
  containerClassName,
}: {
  children: ReactNode;
  as?: keyof typeof TAGS;
  rectangleClassName?: string;
  pointerClassName?: string;
  containerClassName?: string;
}): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const reduced = useReducedMotion();
  const Tag = TAGS[as] as typeof motion.div;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    setDimensions({ width, height });

    // Boîte de bordure (l'original lisait contentRect : sans le padding, le
    // cadre s'arrêtait avant la dernière lettre).
    const resizeObserver = new ResizeObserver(() => {
      const { width, height } = el.getBoundingClientRect();
      setDimensions({ width, height });
    });
    resizeObserver.observe(el);
    return () => resizeObserver.disconnect();
  }, []);

  const ease = [0.16, 1, 0.3, 1] as const;
  const draw = reduced ? 0 : 0.9;
  const ready = dimensions.width > 0 && dimensions.height > 0;

  return (
    <Tag className={cn('eg-ph', containerClassName)} ref={containerRef}>
      {children}
      {ready && (
        <motion.span
          aria-hidden
          className="eg-ph__layer"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, amount: 0.8 }}
          transition={{ duration: reduced ? 0 : 0.3, ease }}
        >
          <motion.span
            className={cn('eg-ph__rect', rectangleClassName)}
            initial={{ width: 0, height: 0 }}
            whileInView={{ width: dimensions.width, height: dimensions.height }}
            viewport={{ once: true, amount: 0.8 }}
            transition={{ duration: draw, ease }}
          />
          <motion.span
            className="eg-ph__cursor"
            initial={{ opacity: 0, x: 0, y: 0 }}
            whileInView={{ opacity: 1, x: dimensions.width + 4, y: dimensions.height + 4 }}
            viewport={{ once: true, amount: 0.8 }}
            style={{ rotate: -90 }}
            transition={{ opacity: { duration: reduced ? 0 : 0.1, ease }, duration: draw, ease }}
          >
            <Pointer className={cn('eg-ph__pointer', pointerClassName)} />
          </motion.span>
        </motion.span>
      )}
    </Tag>
  );
}

const Pointer = ({ ...props }: SVGProps<SVGSVGElement>): React.JSX.Element => {
  return (
    <svg
      stroke="currentColor"
      fill="currentColor"
      strokeWidth="1"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 16 16"
      height="1em"
      width="1em"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path d="M14.082 2.182a.5.5 0 0 1 .103.557L8.528 15.467a.5.5 0 0 1-.917-.007L5.57 10.694.803 8.652a.5.5 0 0 1-.006-.916l12.728-5.657a.5.5 0 0 1 .556.103z"></path>
    </svg>
  );
};
