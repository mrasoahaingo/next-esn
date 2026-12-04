"use client"

import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

/*
 * Boutons de l'établi (r37, « Verre doux ») : les pilules de la landing.
 * `default` = pilule azur brillante (l'action principale), `secondary` = pilule
 * sombre brillante (claire en thème sombre), `outline` = puce givrée, `ghost`
 * = rien au repos, une teinte au survol. Survol : le bouton avance d'un pixel ;
 * appui : il s'enfonce. Rayon pilule partout, sauf dans un groupe de boutons.
 */
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-full border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-[background-color,background-image,box-shadow,color,transform,opacity] duration-[120ms] ease-[cubic-bezier(0.16,1,0.3,1)] outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transition-none disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 in-data-[slot=button-group]:rounded-lg dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "pill-azur hover:bg-(image:--pill-azur-hover) hover:-translate-y-px active:bg-(image:--pill-azur-press) active:translate-y-px aria-expanded:bg-(image:--pill-azur-press) disabled:shadow-none",
        outline:
          "pill-quiet border-(--glass-line) hover:bg-(image:--pill-quiet-hover) hover:-translate-y-px aria-expanded:bg-(image:--pill-quiet-hover) disabled:shadow-none",
        secondary:
          "pill-dark hover:bg-(image:--pill-dark-hover) hover:-translate-y-px aria-expanded:bg-(image:--pill-dark-hover) disabled:shadow-none",
        ghost:
          "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
        /** Confirmation d'une suppression (dans un AlertDialog) : pilule rouge pleine. */
        danger:
          "bg-destructive text-destructive-foreground shadow-(--danger-shadow) hover:-translate-y-px hover:bg-destructive/90 disabled:shadow-none",
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-8 gap-1.5 px-3 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5",
        xs: "h-6 gap-1 px-2 text-xs has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 px-2.5 text-[0.8rem] has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-9 gap-1.5 px-3.5 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        icon: "size-8",
        "icon-xs": "size-6 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-7",
        "icon-lg": "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
