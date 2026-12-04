'use client';

import { useId, useMemo } from 'react';
import type { PositioningEmail } from '@/lib/schema';
import { Input } from '@/components/ui/input';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { draftParagraphs } from './draft-stream';

/** Un mot qui arrive entre en fondu seul (opacité, 350 ms comme le flux de la landing) ; rien en mouvement réduit. */
const WORD = 'animate-in fade-in duration-[350ms] ease-out motion-reduce:animate-none';

/**
 * Un brouillon d'e-mail pendant que l'IA l'écrit (r36, la visite 04 de la
 * landing dans l'établi, gold « ai-chat ») : la même géométrie que l'éditeur
 * (objet dans son champ, corps dans sa boîte de 300 px), pour qu'il prenne sa
 * place sans que rien bouge. Tant que le corps est vide, « Rédaction du
 * brouillon… » et trois lignes tiennent la boîte ; ils sortent entièrement
 * (220 ms) quand le premier mot arrive, puis chaque mot entre en fondu à sa
 * place, les mots déjà là ne bougent plus. Jamais un fondu du texte complet.
 */
export function EmailDraftStream({
  email,
  title,
}: {
  email: Partial<PositioningEmail> | null;
  title: string;
}): React.JSX.Element {
  const uid = useId();
  const subjectId = `${uid}-subject`;
  const bodyId = `${uid}-body`;
  const paragraphs = useMemo(() => draftParagraphs(email?.body), [email?.body]);
  const started = paragraphs.length > 0;
  let index = 0;

  return (
    <section aria-label={title} aria-busy="true">
      <FieldGroup className="gap-4">
        <Field>
          <FieldLabel htmlFor={subjectId} className="text-xs text-muted-foreground">
            Objet
          </FieldLabel>
          {email?.subject ? (
            <Input id={subjectId} value={email.subject} readOnly disabled placeholder="Objet de l’e-mail" />
          ) : (
            <span
              id={subjectId}
              className="flex h-8 items-center rounded-lg border border-input px-2.5 dark:bg-input/30"
              aria-hidden
            >
              <Skeleton className="h-3 w-56 max-w-full motion-reduce:animate-none" />
            </span>
          )}
        </Field>
        <Field>
          <FieldLabel htmlFor={bodyId} className="text-xs text-muted-foreground">
            Corps
          </FieldLabel>
          <div id={bodyId} className="relative overflow-hidden rounded-md border border-input bg-background">
            {/* Le texte occupe sa place dès le premier mot ; le squelette est posé dessus et sort avant lui. */}
            <div className="prose prose-sm min-h-[300px] max-w-none px-3 py-2 text-foreground dark:prose-invert [&_p]:my-1 [&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-5 [&_li]:my-0.5">
              {paragraphs.map((p, pi) =>
                p.bullet ? (
                  <ul key={pi}>
                    <li>
                      {p.words.map((w) => {
                        const k = index++;
                        return (
                          <span key={k} className={WORD}>
                            {w}{' '}
                          </span>
                        );
                      })}
                    </li>
                  </ul>
                ) : (
                  <p key={pi}>
                    {p.words.map((w) => {
                      const k = index++;
                      return (
                        <span key={k} className={WORD}>
                          {w}{' '}
                        </span>
                      );
                    })}
                  </p>
                ),
              )}
            </div>
            <div
              aria-hidden
              className={cn(
                'pointer-events-none absolute inset-x-3 top-2 flex flex-col gap-2.5 transition-opacity duration-[220ms] motion-reduce:transition-none',
                started && 'opacity-0',
              )}
            >
              <span className="text-xs text-muted-foreground">Rédaction du brouillon…</span>
              <Skeleton className="h-3 w-full motion-reduce:animate-none" />
              <Skeleton className="h-3 w-[94%] motion-reduce:animate-none" />
              <Skeleton className="h-3 w-[58%] motion-reduce:animate-none" />
            </div>
          </div>
        </Field>
      </FieldGroup>
    </section>
  );
}
