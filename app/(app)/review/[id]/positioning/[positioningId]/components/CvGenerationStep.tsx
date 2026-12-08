'use client';

import { useMemo } from 'react';
import { FileText } from 'lucide-react';
import type { ExtractedCV } from '@/lib/schema';
import { summarizeTailoredCvIntegrity } from '@/lib/services/tailored-cv-integrity';
import { sanitizeExtractedCv } from '@/lib/utils/cv-sanitize';
import type { PositioningGenerateStreamMeta } from '@/lib/types/positioning-generate-stream';
import { usePositioningStore } from '@/lib/stores/positioning.store';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Panel, PanelBody, PanelHeader } from '@/components/app/panel';
import { StatusBadge } from '@/components/app/status-badge';
import { TailoredCvForm } from './TailoredCvForm';
import { AiGenerationInfoIcon } from '@/components/ai/ai-generation-info';

interface CvGenerationStepProps {
  isStreaming: boolean;
  streamMeta?: PositioningGenerateStreamMeta | null;
  onGenerateCv: () => void;
  /** Ouvre la comparaison CV extrait / CV retravaillé. */
  onCompare: () => void;
  compareDisabled?: boolean;
  positioningStatus?: string | null;
  /** Détail par tâche LLM des modèles utilisés lors de la dernière génération. */
  generationModelsByTask?: Record<string, string> | null;
  /** CV d'origine du candidat : sert à dire si le CV retravaillé s'en écarte (phase 15). */
  sourceCv?: ExtractedCV | null;
}

/** « 14 passages mis en gras » ; le texte est celui du CV d'origine, ou s'en écarte et où. */
function integrityLine(boldSegments: number, differences: ReadonlyArray<{ label: string }>): string {
  const bold =
    boldSegments > 0 ? `${boldSegments} passage${boldSegments > 1 ? 's' : ''} mis en gras` : 'aucun passage mis en gras';
  if (differences.length === 0) return `Même texte que le CV d’origine, ${bold}.`;
  const shown = differences.slice(0, 3).map((d) => d.label);
  const more = differences.length - shown.length;
  return `${differences.length} écart${differences.length > 1 ? 's' : ''} avec le CV d’origine (${shown.join(' ; ')}${more > 0 ? ` et ${more} autre${more > 1 ? 's' : ''}` : ''}), ${bold}.`;
}

/**
 * Étape 3, colonne de gauche : une ligne d’en-tête « CV retravaillé » puis les sections du
 * dossier, chacune dans son propre panneau (les composants de l’écran CV rendent le leur :
 * pas de panneau dans un panneau). « Exporter le PDF » est la primaire de l'en-tête de page ;
 * ici, « Comparer » et « Régénérer ».
 */
export function CvGenerationStep({
  isStreaming,
  streamMeta,
  onGenerateCv,
  onCompare,
  compareDisabled,
  positioningStatus,
  generationModelsByTask,
  sourceCv,
}: CvGenerationStepProps) {
  const { tailoredCv, updateTailoredCvField } = usePositioningStore();

  // Recalculé à l'affichage : une retouche du recruteur dans le formulaire se voit aussitôt.
  const integrity = useMemo(
    () => (tailoredCv && sourceCv ? summarizeTailoredCvIntegrity(sanitizeExtractedCv(sourceCv), tailoredCv as ExtractedCV) : null),
    [tailoredCv, sourceCv],
  );

  const hasCv = !!tailoredCv;
  const generateMode = streamMeta?.generateMode;
  const cvRun =
    isStreaming && (generateMode === 'cv' || generateMode === 'all' || generateMode === undefined);
  const emailsOnlyRun = isStreaming && generateMode === 'emails';

  const regenLabel =
    positioningStatus === 'error' ? 'Relancer la génération' : hasCv ? 'Régénérer' : 'Générer le CV';

  return (
    <section aria-labelledby="tailored-cv-heading" className="space-y-4">
      <Panel>
      <PanelHeader
        className={tailoredCv ? "border-b-0" : undefined}
        id="tailored-cv-heading"
        icon={FileText}
        title="CV retravaillé"
        description={
          integrity && !isStreaming ? (
            <span className={integrity.differences.length > 0 ? 'text-warning' : undefined}>
              {integrityLine(integrity.boldSegments, integrity.differences)}
            </span>
          ) : (
            'Le CV d’origine, avec en gras ce qui répond à la fiche ; modifiable avant export.'
          )
        }
        actions={
          <>
            {cvRun ? (
              <StatusBadge tone="info" pulse>
                En cours
              </StatusBadge>
            ) : null}
            <AiGenerationInfoIcon
              variant="positioning_generate"
              modelsByTask={generationModelsByTask}
              className="h-7 w-7"
            />
            <Button type="button" variant="ghost" size="sm" onClick={onCompare} disabled={compareDisabled}>
              Comparer
            </Button>
            {!isStreaming ? (
              <Button type="button" variant="outline" size="sm" onClick={onGenerateCv}>
                {regenLabel}
              </Button>
            ) : null}
          </>
        }
      />

      {tailoredCv ? null : cvRun ? (
        <PanelBody className="flex flex-col gap-6" aria-busy="true" aria-label="Génération du CV retravaillé">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex flex-col gap-3">
              <Skeleton className="h-4 w-1/4 animate-none" />
              <Skeleton className="h-3 w-full animate-none" />
              <Skeleton className="h-3 w-5/6 animate-none" />
              <Skeleton className="h-3 w-2/3 animate-none" />
            </div>
          ))}
        </PanelBody>
      ) : emailsOnlyRun ? (
        <PanelBody>
          <p className="text-sm text-muted-foreground">
            Cette exécution ne régénère pas le CV : ouvrez l’étape « E-mails ».
          </p>
        </PanelBody>
      ) : (
        <PanelBody>
          <p className="text-sm text-muted-foreground">
            Aucun CV retravaillé pour l’instant. Lancez la génération pour obtenir une version alignée sur la fiche.
          </p>
        </PanelBody>
      )}
      </Panel>

      {tailoredCv ? (
        <TailoredCvForm
          data={tailoredCv}
          onUpdateField={updateTailoredCvField}
          readOnly={isStreaming}
        />
      ) : null}
    </section>
  );
}
