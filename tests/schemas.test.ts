import { describe, expect, it } from 'vitest';
import {
  kitRequestSchema,
  LIMITS,
  optimizeRequestSchema,
  parseKitJson,
  parseOptimizeJson,
} from '@/lib/schemas';
import { SAMPLE_RESUME } from './fixtures';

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

describe('parseOptimizeJson', () => {
  it('remove cercas de markdown e completa campos ausentes', () => {
    const ok = parseOptimizeJson('```json\n{"optimizedResume": {"fullName": "Ana", "skills": ["React", " "]}}\n```');
    expect(ok.optimizedResume.fullName).toBe('Ana');
    expect(ok.optimizedResume.skills).toEqual(['React']);
    expect(ok.optimizedResume.experience).toEqual([]);
    expect(ok.matchedKeywords).toEqual([]);
    expect(ok.rewrites).toEqual([]);
  });

  it('descarta reescritas incompletas', () => {
    const ok = parseOptimizeJson(
      JSON.stringify({
        optimizedResume: { fullName: 'Ana' },
        rewrites: [{ before: 'fiz coisas', after: 'Desenvolvi APIs.' }, { before: 'só antes' }],
      })
    );
    expect(ok.rewrites).toEqual([{ before: 'fiz coisas', after: 'Desenvolvi APIs.' }]);
  });

  it('recusa tipos errados dentro das listas', () => {
    expect(() => parseOptimizeJson('{"optimizedResume": {"skills": ["React", 42]}}')).toThrow();
  });

  it('converte null em valores vazios seguros', () => {
    const ok = parseOptimizeJson(JSON.stringify({ optimizedResume: { fullName: 'Ana', projects: null } }));
    expect(ok.optimizedResume.projects).toEqual([]);
  });

  it('lança erro quando a resposta não é JSON ou falta o currículo', () => {
    expect(() => parseOptimizeJson('Desculpe, não posso ajudar.')).toThrow(SyntaxError);
    expect(() => parseOptimizeJson('{"improvements": []}')).toThrow();
  });
});

describe('kit', () => {
  it('parseKitJson completa campos ausentes', () => {
    expect(parseKitJson('{"coverLetter": "Olá"}')).toEqual({
      coverLetter: 'Olá',
      linkedinHeadline: '',
      linkedinAbout: '',
    });
  });

  it('kitRequestSchema aceita um currículo estruturado e recusa um gigante', () => {
    expect(kitRequestSchema.safeParse({ resume: SAMPLE_RESUME }).success).toBe(true);
    const huge = { ...SAMPLE_RESUME, summary: 'x'.repeat(LIMITS.resumeMax * 2) };
    expect(kitRequestSchema.safeParse({ resume: huge }).success).toBe(false);
  });
});
