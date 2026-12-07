import { cn } from "@/lib/utils";
import React from "react";

/**
 * Aceternity « Background Gradient », réécrit pour Esneo (2026-12-07,
 * quick-261207-roq). L'original animait `background-position` de deux nappes
 * par motion, dont une floutée (`blur-xl`), sans fin et même hors écran :
 * recalcul de style, repeinte et re-flou à chaque image, sur le fil principal.
 * Ici la nappe fait 400 % de la boîte et glisse en `transform` (animation CSS
 * `bg-grad-drift`, components/landing/ace/ace.css), découpée par une
 * enveloppe arrondie ; le flou du halo est posé sur l'enveloppe. Même trajet
 * (0 % → 100 % → 0 % en 5 s) et rien sur le fil principal. Arrêtée en
 * mouvement réduit.
 */
export const BackgroundGradient = ({
  children,
  className,
  containerClassName,
  animate = true,
}: {
  children?: React.ReactNode;
  className?: string;
  containerClassName?: string;
  animate?: boolean;
}) => {
  const drift = cn(
    "gradient-drift",
    "bg-[radial-gradient(circle_farthest-side_at_0_100%,#00ccb1,transparent),radial-gradient(circle_farthest-side_at_100%_0,#7b61ff,transparent),radial-gradient(circle_farthest-side_at_100%_100%,#ffc414,transparent),radial-gradient(circle_farthest-side_at_0_0,#1ca0fb,#141316)]",
    animate && "gradient-drift--on"
  );
  return (
    <div className={cn("relative p-[4px] group", containerClassName)}>
      <div
        aria-hidden
        className="gradient-clip absolute inset-0 rounded-3xl z-[1] overflow-hidden opacity-60 group-hover:opacity-100 blur-xl transition-opacity duration-500"
      >
        <div className={drift} />
      </div>
      <div aria-hidden className="gradient-clip absolute inset-0 rounded-3xl z-[1] overflow-hidden">
        <div className={drift} />
      </div>

      <div className={cn("relative z-10", className)}>{children}</div>
    </div>
  );
};
