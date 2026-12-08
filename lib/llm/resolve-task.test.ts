import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderTemplate } from '@/lib/llm/template-render';

// Tests unitaires ciblés sur la logique de guard — on teste renderTemplate + détection {{
// plutôt que de mocker Supabase en entier pour resolveLlmTask.
describe('resolveLlmTask — placeholder guard', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renderTemplate laisse {{ intact quand la clé est absente du contexte', () => {
    const result = renderTemplate('Réponds en {{language}}', {});
    expect(result).toBe('Réponds en {{language}}');
  });

  it('renderTemplate résout le placeholder quand la clé est présente', () => {
    const result = renderTemplate('Réponds en {{language}}', { language: 'French' });
    expect(result).toBe('Réponds en French');
  });

  it('detecte les placeholders non résolus via regex /\\{\\{/', () => {
    const prompt = 'Réponds en {{language}}';
    expect(/\{\{/.test(prompt)).toBe(true);
  });

  it('ne détecte pas de placeholder quand le prompt est résolu', () => {
    const prompt = 'Réponds en French';
    expect(/\{\{/.test(prompt)).toBe(false);
  });
});

describe('resolveLlmTask — prompt par défaut', () => {
  /** Client Supabase minimal : la tâche renvoie `taskRow`, pas d'org donc pas d'override. */
  const fakeSupabase = (taskRow: Record<string, unknown> | null) =>
    ({
      from: () => ({
        select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: taskRow, error: null }) }) }),
      }),
    }) as unknown as Parameters<typeof import('@/lib/llm/resolve-task').resolveLlmTask>[0];

  it('utilise le prompt du code quand la tâche n’existe pas en base', async () => {
    const { resolveLlmTask } = await import('@/lib/llm/resolve-task');
    const resolved = await resolveLlmTask(fakeSupabase(null), {
      taskKey: 'cv.text.rewrite',
      orgId: null,
      context: {},
      defaultSystemPrompt: 'Prompt du code',
    });
    expect(resolved.systemPrompt).toBe('Prompt du code');
    expect(resolved.gatewayModelId).toBe('openai/gpt-6-luna');
  });

  it('garde le prompt de la base quand il existe', async () => {
    const { resolveLlmTask } = await import('@/lib/llm/resolve-task');
    const resolved = await resolveLlmTask(
      fakeSupabase({ system_prompt_template: 'Prompt admin', model_id: null, use_extract_json_middleware: false }),
      { taskKey: 'cv.text.rewrite', orgId: null, context: {}, defaultSystemPrompt: 'Prompt du code' },
    );
    expect(resolved.systemPrompt).toBe('Prompt admin');
  });

  it('lève toujours sans prompt en base ni par défaut', async () => {
    const { resolveLlmTask } = await import('@/lib/llm/resolve-task');
    await expect(
      resolveLlmTask(fakeSupabase(null), { taskKey: 'x', orgId: null, context: {} }),
    ).rejects.toThrow('Tâche LLM non configurée');
  });
});
