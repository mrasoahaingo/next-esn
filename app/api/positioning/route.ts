import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSupabase } from '@/lib/utils/supabase';
import { requireOrgId } from '@/lib/utils/auth';
import { POSITIONING_LIST_COLUMNS, toPositioningListItem } from '@/lib/utils/list-payloads';
import { triggerMissionPositioningAnalysis } from '@/lib/services/positioning-analyze-trigger';
import {
  isPositioningWorkflowRunActive,
  resetMissionPositioningForRegeneration,
} from '@/lib/services/positioning-mission-regenerate';

const createPositioningSchema = z.object({
  candidateId: z.string().uuid(),
  jobDescription: z.string().min(1).max(50000).optional(),
  missionId: z.string().uuid().optional(),
});

export async function GET() {
  try {
    const orgId = await requireOrgId();
    const supabase = getSupabase();

    const { data, error } = await supabase
      .from('positionings')
      .select(POSITIONING_LIST_COLUMNS)
      .eq('org_id', orgId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    // Supabase type `candidates` en tableau faute de types générés : une ligne a au plus un candidat.
    return NextResponse.json(
      (data ?? []).map((row) =>
        toPositioningListItem(row as unknown as Parameters<typeof toPositioningListItem>[0]),
      ),
    );
  } catch (error: unknown) {
    if (error instanceof NextResponse) return error;
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const orgId = await requireOrgId();
    const parsed = createPositioningSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
    }
    const { candidateId, jobDescription, missionId } = parsed.data;
    const supabase = getSupabase();

    let finalJobDescription = jobDescription ?? '';

    if (missionId) {
      const { data: mission, error: missionError } = await supabase
        .from('missions')
        .select('job_description')
        .eq('id', missionId)
        .eq('org_id', orgId)
        .single();

      if (missionError) throw missionError;
      finalJobDescription = mission.job_description ?? finalJobDescription;

      const { data: existingRows, error: existingError } = await supabase
        .from('positionings')
        .select('id, workflow_run_id')
        .eq('candidate_id', candidateId)
        .eq('mission_id', missionId)
        .eq('org_id', orgId)
        .order('created_at', { ascending: false })
        .limit(1);

      if (existingError) throw existingError;
      const existing = existingRows?.[0];

      if (existing) {
        const runActive = await isPositioningWorkflowRunActive(
          existing.workflow_run_id as string | null | undefined,
        );
        if (runActive) {
          const { data: refreshed } = await supabase
            .from('positionings')
            .select()
            .eq('id', existing.id)
            .eq('org_id', orgId)
            .single();
          return NextResponse.json(refreshed ?? existing);
        }

        await resetMissionPositioningForRegeneration(
          supabase,
          existing.id as string,
          orgId,
          finalJobDescription,
        );
        await triggerMissionPositioningAnalysis(supabase, existing.id as string);
        const { data: refreshed } = await supabase
          .from('positionings')
          .select()
          .eq('id', existing.id)
          .eq('org_id', orgId)
          .single();
        return NextResponse.json(refreshed ?? existing);
      }
    }

    const { data, error } = await supabase
      .from('positionings')
      .insert({
        candidate_id: candidateId,
        job_description: finalJobDescription,
        mission_id: missionId || null,
        status: 'draft',
        org_id: orgId,
        added_via: missionId ? 'existing_candidate' : null,
      })
      .select()
      .single();

    if (error) throw error;

    if (missionId) {
      await triggerMissionPositioningAnalysis(supabase, data.id);
      const { data: refreshed } = await supabase
        .from('positionings')
        .select()
        .eq('id', data.id)
        .eq('org_id', orgId)
        .single();
      return NextResponse.json(refreshed ?? data);
    }

    return NextResponse.json(data);
  } catch (error: unknown) {
    if (error instanceof NextResponse) return error;
    console.error('Create positioning error:', error);
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
