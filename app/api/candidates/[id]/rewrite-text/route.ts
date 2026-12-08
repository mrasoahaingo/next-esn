import { after } from 'next/server';
import { NextRequest, NextResponse } from 'next/server';
import { generateObject } from 'ai';
import { getSupabase } from '@/lib/utils/supabase';
import { requireOrgId } from '@/lib/utils/auth';
import { createGatewayLanguageModel, llmFactualGenerationSettings } from '@/lib/ai';
import { logAiUsage } from '@/lib/services/ai-usage.service';
import { resolveLlmTask } from '@/lib/llm/resolve-task';
import { TASK_KEY } from '@/lib/llm/task-keys';
import {
  buildCvTextRewriteUserContent,
  CV_TEXT_REWRITE_DEFAULT_SYSTEM_PROMPT,
  cleanCvTextRewriteOutput,
  cvTextRewriteOutputSchema,
  cvTextRewriteRequestSchema,
} from '@/lib/services/cv-text-rewrite.service';

/** Corrige ou reformule un texte du CV extrait (bouton spark de la relecture). Rien n'est écrit sur le candidat. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const orgId = await requireOrgId();
    const { id: candidateId } = await params;

    const parsed = cvTextRewriteRequestSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: 'Requête invalide', fieldErrors: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const supabase = getSupabase();
    const { data: candidate, error } = await supabase
      .from('candidates')
      .select('id')
      .eq('id', candidateId)
      .eq('org_id', orgId)
      .maybeSingle();

    if (error || !candidate) {
      return NextResponse.json({ error: 'CV introuvable' }, { status: 404 });
    }

    const resolved = await resolveLlmTask(supabase, {
      taskKey: TASK_KEY.CV_TEXT_REWRITE,
      orgId,
      context: {},
      defaultSystemPrompt: CV_TEXT_REWRITE_DEFAULT_SYSTEM_PROMPT,
    });
    const model = createGatewayLanguageModel(resolved.gatewayModelId, resolved.useExtractJson);
    const userContent = buildCvTextRewriteUserContent(parsed.data);

    const start = Date.now();
    const { object, usage } = await generateObject({
      ...llmFactualGenerationSettings,
      model,
      schema: cvTextRewriteOutputSchema,
      system: resolved.systemPrompt,
      messages: [{ role: 'user', content: userContent }],
    });
    const durationMs = Date.now() - start;

    const text = cleanCvTextRewriteOutput(object.text);
    if (!text) {
      return NextResponse.json({ error: 'L’IA a renvoyé un texte vide' }, { status: 502 });
    }

    after(() =>
      logAiUsage(supabase, {
        operation: 'generation',
        candidateId,
        orgId,
        aiModel: resolved.gatewayModelId,
        taskKey: TASK_KEY.CV_TEXT_REWRITE,
        branch: `${parsed.data.mode}:${parsed.data.kind}`,
        durationMs,
        usage,
        inputPayload: {
          system: resolved.systemPrompt,
          messages: [{ role: 'user' as const, content: userContent }],
        },
        outputPayload: object,
      }),
    );

    return NextResponse.json({ text });
  } catch (error: unknown) {
    if (error instanceof NextResponse) return error;
    console.error('CV text rewrite error:', error);
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
