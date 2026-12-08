import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSupabase } from '@/lib/utils/supabase';
import { requireOrgId } from '@/lib/utils/auth';
import {
  jobPostingRequirementTierSchema,
  type JobPostingAnalysis,
  type PositioningAnalysis,
} from '@/lib/schema';
import {
  applyRubricToAnalysis,
  hasScoringRubric,
  reweightRubric,
  rubricMatchesKeyPoints,
  scoringKeyPoints,
} from '@/lib/services/positioning-rubric-score';
import { applyRubricAdjustment, rubricAdjustmentChanges } from '@/lib/services/rubric-adjustment';

const adjustRubricSchema = z.object({
  keyPoints: z
    .array(
      z.object({
        id: z.string().min(1),
        requirementTier: jobPostingRequirementTierSchema,
        /** Points sur 100 ; sans objet pour un critère bloquant. */
        weightPoints: z.number().min(1).max(100).optional(),
      }),
    )
    .min(1)
    .max(200),
});

/**
 * Ajuste le barème d'une mission (niveau d'exigence et poids des critères), puis recalcule
 * les positionnements de la mission sur ce barème, sans appel au modèle : les verdicts, les
 * citations et les corrections du recruteur sont gardés.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const orgId = await requireOrgId();
    const { id } = await params;
    const parsed = adjustRubricSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Barème invalide', fieldErrors: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const supabase = getSupabase();
    const { data: mission, error: missionError } = await supabase
      .from('missions')
      .select('id, job_analysis, job_analysis_workflow_run_id')
      .eq('id', id)
      .eq('org_id', orgId)
      .single();
    if (missionError || !mission) {
      return NextResponse.json({ error: 'Mission introuvable' }, { status: 404 });
    }
    if (mission.job_analysis_workflow_run_id) {
      return NextResponse.json({ error: 'L’analyse de la fiche est en cours : réessayez une fois qu’elle est terminée.' }, { status: 409 });
    }

    const jobAnalysis = mission.job_analysis as JobPostingAnalysis | null;
    const keyPoints = jobAnalysis?.keyPoints ?? [];
    if (!jobAnalysis || keyPoints.length === 0) {
      return NextResponse.json({ error: 'La fiche n’a pas encore de barème à ajuster.' }, { status: 409 });
    }
    const known = new Set(keyPoints.map((kp) => kp.id));
    const unknown = parsed.data.keyPoints.filter((adjustment) => !known.has(adjustment.id));
    if (unknown.length > 0) {
      return NextResponse.json(
        { error: 'Le barème a changé depuis l’ouverture de la page : rechargez-la avant d’ajuster.' },
        { status: 409 },
      );
    }

    const nextKeyPoints = applyRubricAdjustment(keyPoints, parsed.data.keyPoints);
    if (!hasScoringRubric(nextKeyPoints)) {
      return NextResponse.json({ error: 'Gardez au moins un critère pondéré : sans lui, aucun score ne se calcule.' }, { status: 400 });
    }
    if (!rubricAdjustmentChanges(keyPoints, nextKeyPoints)) {
      return NextResponse.json({ changed: false, positioningsUpdated: 0, positioningsStale: 0, scoreChanges: [] });
    }

    const nextJobAnalysis: JobPostingAnalysis = {
      ...jobAnalysis,
      keyPoints: nextKeyPoints,
      rubricAdjustedAt: new Date().toISOString(),
    };
    const { error: updateError } = await supabase
      .from('missions')
      .update({ job_analysis: nextJobAnalysis, updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('org_id', orgId);
    if (updateError) throw updateError;

    // Les positionnements déjà jugés suivent le nouveau barème.
    const { data: positionings, error: positioningsError } = await supabase
      .from('positionings')
      .select('id, analysis')
      .eq('mission_id', id)
      .eq('org_id', orgId)
      .not('analysis', 'is', null);
    if (positioningsError) throw positioningsError;

    const scoring = scoringKeyPoints(nextJobAnalysis);
    const scoreChanges: Array<{ id: string; before: number | null; after: number | null }> = [];
    let positioningsUpdated = 0;
    // Jugés sur un barème d'avant une réanalyse de la fiche : leurs critères ne sont plus
    // ceux de la mission, seule une nouvelle analyse du positionnement les remet à jour.
    let positioningsStale = 0;
    for (const row of positionings ?? []) {
      const analysis = row.analysis as Partial<PositioningAnalysis> | null;
      if (!analysis?.rubric || analysis.rubric.criteria.length === 0) continue;
      if (!rubricMatchesKeyPoints(analysis.rubric, keyPoints)) {
        positioningsStale += 1;
        continue;
      }
      const next = applyRubricToAnalysis(analysis, reweightRubric(analysis.rubric, scoring));
      const { error: writeError } = await supabase
        .from('positionings')
        .update({ analysis: next, updated_at: new Date().toISOString() })
        .eq('id', row.id as string)
        .eq('org_id', orgId);
      if (writeError) throw writeError;
      positioningsUpdated += 1;
      const before = typeof analysis.matchScore === 'number' ? analysis.matchScore : null;
      const after = typeof next.matchScore === 'number' ? next.matchScore : null;
      if (before !== after) scoreChanges.push({ id: row.id as string, before, after });
    }

    return NextResponse.json({ changed: true, positioningsUpdated, positioningsStale, scoreChanges });
  } catch (error: unknown) {
    if (error instanceof NextResponse) return error;
    console.error('Rubric adjustment error:', error);
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
