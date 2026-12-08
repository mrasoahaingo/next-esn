import { NextResponse } from 'next/server';
import { getSupabase } from '@/lib/utils/supabase';
import { requireOrgId } from '@/lib/utils/auth';
import { CANDIDATE_LIST_COLUMNS, toCandidateListItem } from '@/lib/utils/list-payloads';

export async function GET() {
  try {
    const orgId = await requireOrgId();
    const supabase = getSupabase();

    const { data, error } = await supabase
      .from('candidates')
      .select(CANDIDATE_LIST_COLUMNS)
      .eq('org_id', orgId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return NextResponse.json((data ?? []).map(toCandidateListItem));
  } catch (error: unknown) {
    if (error instanceof NextResponse) return error;
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
