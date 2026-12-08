'use client';

import Link from 'next/link';
import { Copy } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { StatusBadge, type StatusTone } from '@/components/app/status-badge';
import { cn } from '@/lib/utils';
import {
  RUBRIC_SOLIDITY_LABEL,
  buildClientQuestionsMessage,
  type RubricSolidity,
  type RubricSolidityLevel,
} from '@/lib/services/rubric-solidity';

const LEVEL_TONE: Record<RubricSolidityLevel, StatusTone> = { solid: 'ok', fragile: 'warn', poor: 'err' };

export interface RubricSolidityBandProps {
  solidity: RubricSolidity;
  /** Les questions à poser au client (`clientQuestions`). */
  questions: ReadonlyArray<string>;
  mission: { title?: string | null; company?: string | null };
  /** Lien vers la page de la mission, quand le bandeau est lu ailleurs (positionnement). */
  missionHref?: string | null;
  className?: string;
}

/**
 * La solidité du barème d'une mission (phase 18) : l'état, chaque constat avec ce qu'il y
 * a à faire, et le message à copier pour le client. Sans constat ni question, rien.
 */
export function RubricSolidityBand({
  solidity,
  questions,
  mission,
  missionHref,
  className,
}: RubricSolidityBandProps): React.JSX.Element | null {
  const message = buildClientQuestionsMessage({ mission, questions });
  if (solidity.issues.length === 0 && !message) return null;

  const copy = (): void => {
    if (!message) return;
    navigator.clipboard
      .writeText(message)
      .then(() =>
        toast.success(
          questions.length > 1
            ? `Message copié : ${questions.length} questions pour le client.`
            : 'Message copié : une question pour le client.',
        ),
      )
      .catch(() => toast.error('Copie impossible : le navigateur a refusé l’accès au presse-papiers.'));
  };

  return (
    <section aria-label="Solidité du barème" className={cn('flex flex-col gap-2.5 px-4 py-3', className)}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <StatusBadge tone={LEVEL_TONE[solidity.level]}>{RUBRIC_SOLIDITY_LABEL[solidity.level]}</StatusBadge>
        <div className="flex flex-wrap items-center gap-1.5">
          {missionHref ? (
            <Button variant="ghost" size="sm" nativeButton={false} render={<Link href={missionHref} />}>
              Ouvrir la mission
            </Button>
          ) : null}
          {message ? (
            <Button type="button" variant="outline" size="sm" onClick={copy}>
              <Copy data-icon="inline-start" />
              Copier le message au client
            </Button>
          ) : null}
        </div>
      </div>
      {solidity.issues.length > 0 ? (
        <ul className="flex flex-col gap-1.5">
          {solidity.issues.map((issue) => (
            <li key={issue.code} className="text-xs leading-relaxed">
              <span className="text-foreground">{issue.message}</span>{' '}
              <span className="text-muted-foreground">{issue.hint}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
