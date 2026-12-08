'use client';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { formatRubricAdjustedDate } from './mission-format';

export interface RubricReanalysisDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  /** Date du dernier ajustement du barème (`rubricAdjustedAt`). */
  adjustedAt?: string | null;
  /** Ce qui déclenche la nouvelle analyse : la relance, ou l'enregistrement d'une fiche modifiée. */
  reason?: 'relaunch' | 'description';
}

/**
 * Confirmation avant une nouvelle analyse de la fiche quand le recruteur a ajusté le
 * barème (phase 18) : l'analyse refait le barème, l'ajustement serait perdu sans un mot.
 */
export function RubricReanalysisDialog({
  open,
  onOpenChange,
  onConfirm,
  adjustedAt,
  reason = 'relaunch',
}: RubricReanalysisDialogProps): React.JSX.Element {
  const adjustedOn = formatRubricAdjustedDate(adjustedAt);
  const fromDescription = reason === 'description';
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {fromDescription ? 'Enregistrer la fiche et refaire le barème ?' : 'Relancer l’analyse et refaire le barème ?'}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {/* La date abrégée finit par un point (« 8 déc. ») : elle se met entre parenthèses. */}
            Vous avez ajusté le barème de cette mission{adjustedOn ? ` (${adjustedOn})` : ''}.{' '}
            {fromDescription
              ? 'Enregistrer une fiche modifiée relance son analyse, qui refait le barème à partir du texte'
              : 'Une nouvelle analyse refait le barème à partir de la fiche'}
            {' '}: vos niveaux d’exigence et vos points seront perdus.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Garder mon barème</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              onOpenChange(false);
              onConfirm();
            }}
          >
            {fromDescription ? 'Enregistrer et relancer' : 'Relancer l’analyse'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
