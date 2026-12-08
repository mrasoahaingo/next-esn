import { NextRequest, NextResponse } from 'next/server';
import type { ExtractedCV, JobPostingAnalysis, PositioningAnalysis } from '@/lib/schema';
import { buildMatchSheet } from '@/lib/services/match-sheet';
import { generateMatchSheetPdf } from '@/lib/services/match-sheet-pdf';
import { scoringKeyPoints } from '@/lib/services/positioning-rubric-score';
import { requireOrgId } from '@/lib/utils/auth';
import { computeReferenceYearsOfExperience } from '@/lib/utils/cv-experience-time';
import { getSupabase } from '@/lib/utils/supabase';
import { getTemplateConfig, mergeTemplateWithDefaults } from '@/lib/utils/template';

/**
 * Fiche de synthèse client (phase 17) : le PDF d'une page qui met chaque critère de la
 * mission en face de ce que le CV montre. Construite à partir de l'analyse enregistrée,
 * sans appel au modèle ; rendue à la demande, rien n'est stocké.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const orgId = await requireOrgId();
    const { id } = await params;
    const supabase = getSupabase();

    const { data: positioning, error } = await supabase
      .from('positionings')
      .select('id, analysis, candidates(extracted_data), missions(title, company, job_analysis)')
      .eq('id', id)
      .eq('org_id', orgId)
      .single();

    if (error || !positioning) {
      return NextResponse.json({ error: 'Positionnement introuvable.' }, { status: 404 });
    }

    const analysis = positioning.analysis as Partial<PositioningAnalysis> | null;
    const candidate = positioning.candidates as unknown as { extracted_data?: ExtractedCV | null } | null;
    const mission = positioning.missions as unknown as {
      title?: string | null;
      company?: string | null;
      job_analysis?: Partial<JobPostingAnalysis> | null;
    } | null;
    const cv = candidate?.extracted_data ?? null;
    const now = new Date();

    const templateConfig = mergeTemplateWithDefaults(await getTemplateConfig(orgId, undefined));
    const sheet = buildMatchSheet({
      rubric: analysis?.rubric,
      skillMatches: analysis?.skillMatches,
      keyPoints: scoringKeyPoints(mission?.job_analysis),
      cv,
      mission,
      showCandidateName: templateConfig.header.showCandidateName,
      yearsOfExperience: cv ? computeReferenceYearsOfExperience(cv, now) : null,
      date: now,
    });

    if (!sheet) {
      return NextResponse.json(
        { error: 'La fiche de synthèse demande une analyse calculée sur le barème de la mission.' },
        { status: 409 },
      );
    }

    const pdf = await generateMatchSheetPdf(sheet, templateConfig);
    const slug = sheet.candidateName.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'candidat';
    const fileName = `Fiche_de_synthese_${slug}.pdf`;

    return new Response(Buffer.from(pdf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${fileName}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error: unknown) {
    if (error instanceof NextResponse) return error;
    console.error('Match sheet error:', error);
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
