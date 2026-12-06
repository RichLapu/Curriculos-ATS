import { describe, expect, it } from 'vitest';
import { LIMITS, optimizeRequestSchema, parseAiJson } from '@/lib/schemas';

describe('optimizeRequestSchema', () => {
  const resumeText = 'x'.repeat(LIMITS.resumeMin);

  it('aplica valores padrão para vaga e idioma', () => {
    expect(optimizeRequestSchema.parse({ resumeText })).toEqual({
      resumeText,
      jobDescription: '',
      language: 'pt-BR',
    });
  });

  it('troca idiomas desconhecidos por pt-BR', () => {
    expect(optimizeRequestSchema.parse({ resumeText, language: 'fr-FR' }).language).toBe('pt-BR');
  });

  it('rejeita currículos curtos ou longos demais', () => {
    expect(optimizeRequestSchema.safeParse({ resumeText: 'curto' }).success).toBe(false);
    expect(
      optimizeRequestSchema.safeParse({ resumeText: 'x'.repeat(LIMITS.resumeMax + 1) }).success
    ).toBe(false);
  });

  it('rejeita descrição de vaga acima do limite', () => {
    const result = optimizeRequestSchema.safeParse({
      resumeText,
      jobDescription: 'x'.repeat(LIMITS.jobDescriptionMax + 1),
    });
    expect(result.success).toBe(false);
  });
});

describe('parseAiJson', () => {
  it('remove cercas de markdown e completa campos ausentes', () => {
    const ok = parseAiJson('```json\n{"optimizedResume": {"fullName": "Ana", "skills": ["React", " "]}}\n```');
    expect(ok.optimizedResume.fullName).toBe('Ana');
    expect(ok.optimizedResume.skills).toEqual(['React']);
    expect(ok.optimizedResume.experience).toEqual([]);
    expect(ok.coverLetter).toBe('');
    expect(ok.matchedKeywords).toEqual([]);
  });

  it('recusa tipos errados dentro das listas', () => {
    expect(() => parseAiJson('{"optimizedResume": {"skills": ["React", 42]}}')).toThrow();
  });

  it('converte null em valores vazios seguros', () => {
    const ok = parseAiJson(
      JSON.stringify({ coverLetter: null, optimizedResume: { fullName: 'Ana', projects: null } })
    );
    expect(ok.coverLetter).toBe('');
    expect(ok.optimizedResume.projects).toEqual([]);
  });

  it('lança erro quando a resposta não é JSON', () => {
    expect(() => parseAiJson('Desculpe, não posso ajudar.')).toThrow(SyntaxError);
  });

  it('lança erro quando falta o currículo otimizado', () => {
    expect(() => parseAiJson('{"coverLetter": "oi"}')).toThrow();
  });
});
