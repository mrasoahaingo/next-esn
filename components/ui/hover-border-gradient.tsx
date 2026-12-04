import type { ReactNode, CSSProperties } from 'react';
import { cn } from '@/lib/utils';

/**
 * Aceternity « Hover Border Gradient » (ui.aceternity.com/components/hover-border-gradient),
 * installé par le registre @aceternity puis réécrit pour Esneo : le point de
 * lumière fait le tour du liseré d'une pilule. L'original tournait un dégradé
 * radial par un intervalle React et motion ; ici l'angle est une propriété CSS
 * enregistrée (@property --glint-angle, landing.css .eg-glint) animée en
 * continu, et le halo de survol ou de focus se fond en opacité. Les couleurs
 * sont des jetons (--glass-spec, --color-accent-glow) ; rien ne bouge en
 * mouvement réduit. Le bouton reste l'enfant : l'enveloppe n'est pas
 * interactive.
 */
export function HoverBorderGradient({
  children,
  containerClassName,
  className,
  duration = 6,
  clockwise = true,
}: {
  children: ReactNode;
  containerClassName?: string;
  className?: string;
  /** Durée d'un tour, en secondes. */
  duration?: number;
  clockwise?: boolean;
}): React.JSX.Element {
  return (
    <span
      className={cn('eg-glint', containerClassName)}
      data-direction={clockwise ? 'cw' : 'ccw'}
      style={{ '--glint-duration': `${duration}s` } as CSSProperties}
    >
      <span className="eg-glint__halo" aria-hidden />
      <span className={cn('eg-glint__body', className)}>{children}</span>
      <span className="eg-glint__light" aria-hidden />
    </span>
  );
}
