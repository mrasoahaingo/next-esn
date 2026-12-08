import { describe, expect, it } from 'vitest';
import {
  buildCvTextRewriteUserContent,
  cleanCvTextRewriteOutput,
  cvTextRewriteRequestSchema,
  CV_TEXT_REWRITE_MAX_CHARS,
} from './cv-text-rewrite.service';

describe('cvTextRewriteRequestSchema', () => {
  it('accepte une requête valide', () => {
    const parsed = cvTextRewriteRequestSchema.safeParse({ mode: 'correct', kind: 'mission', text: 'Dévelopement' });
    expect(parsed.success).toBe(true);
  });

  it('refuse un texte vide ou blanc', () => {
    expect(cvTextRewriteRequestSchema.safeParse({ mode: 'rephrase', kind: 'title', text: '   ' }).success).toBe(false);
  });

  it('refuse un texte trop long, un mode ou un champ inconnu', () => {
    const long = 'a'.repeat(CV_TEXT_REWRITE_MAX_CHARS + 1);
    expect(cvTextRewriteRequestSchema.safeParse({ mode: 'correct', kind: 'summary', text: long }).success).toBe(false);
    expect(cvTextRewriteRequestSchema.safeParse({ mode: 'shorten', kind: 'summary', text: 'x' }).success).toBe(false);
    expect(cvTextRewriteRequestSchema.safeParse({ mode: 'correct', kind: 'email', text: 'x' }).success).toBe(false);
  });
});

describe('buildCvTextRewriteUserContent', () => {
  it('contient la consigne, le champ et le texte délimité', () => {
    const content = buildCvTextRewriteUserContent({ mode: 'correct', kind: 'mission', text: 'Mise en place CI' });
    expect(content).toContain('Corrige uniquement');
    expect(content).toContain('mission');
    expect(content).toContain('texte brut');
    expect(content).toContain('<<<\nMise en place CI\n>>>');
  });

  it('demande de garder le Markdown pour le résumé', () => {
    const content = buildCvTextRewriteUserContent({ mode: 'rephrase', kind: 'summary', text: '**Java**' });
    expect(content).toContain('Reformule');
    expect(content).toContain('Format : Markdown.');
  });
});

describe('cleanCvTextRewriteOutput', () => {
  it('retire les espaces et les guillemets englobants', () => {
    expect(cleanCvTextRewriteOutput('  "Tech lead Java"  ')).toBe('Tech lead Java');
    expect(cleanCvTextRewriteOutput('« Tech lead »')).toBe('Tech lead');
    expect(cleanCvTextRewriteOutput('<<<\nTexte\n>>>')).toBe('Texte');
  });

  it('laisse intact un texte sans guillemets englobants', () => {
    expect(cleanCvTextRewriteOutput('Pilotage de l’équipe "Data"')).toBe('Pilotage de l’équipe "Data"');
    expect(cleanCvTextRewriteOutput('**Java** et Spring')).toBe('**Java** et Spring');
  });
});

describe('CV_TEXT_REWRITE_DEFAULT_SYSTEM_PROMPT', () => {
  it('reste aligné sur le prompt seedé par la migration', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const path = await import('node:path');
    const { CV_TEXT_REWRITE_DEFAULT_SYSTEM_PROMPT } = await import('./cv-text-rewrite.service');
    const dir = path.resolve(__dirname, '..', '..', 'supabase', 'migrations');
    const file = readdirSync(dir).find((f) => f.endsWith('_cv_text_rewrite_task.sql'));
    expect(file).toBeDefined();
    const sql = readFileSync(path.join(dir, file!), 'utf8');
    expect(sql).toContain(CV_TEXT_REWRITE_DEFAULT_SYSTEM_PROMPT.replace(/'/g, "''"));
  });
});
