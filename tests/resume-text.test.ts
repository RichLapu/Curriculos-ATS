import { describe, expect, it } from 'vitest';
import { evaluateAtsScore } from '@/lib/ats-scorer';
import { resumeToPlainText } from '@/lib/resume-text';
import { SAMPLE_RESUME } from './fixtures';

describe('resumeToPlainText', () => {
  it('inclui todas as seções, inclusive projetos e certificações', () => {
    const text = resumeToPlainText(SAMPLE_RESUME, 'pt-BR');
    for (const heading of [
      'RESUMO PROFISSIONAL',
      'EXPERIÊNCIA PROFISSIONAL',
      'PROJETOS RELEVANTES',
      'FORMAÇÃO ACADÊMICA',
      'COMPETÊNCIAS TÉCNICAS & FERRAMENTAS',
      'CERTIFICAÇÕES E CURSOS',
    ]) {
      expect(text).toContain(heading);
    }
    expect(text).toContain('• Liderei a migração para microsserviços.');
    expect(text).toContain('AWS Cloud Practitioner');
  });

  it('usa títulos em inglês para EN-US', () => {
    const text = resumeToPlainText(SAMPLE_RESUME, 'en-US');
    expect(text).toContain('WORK EXPERIENCE');
    expect(text).toContain('CERTIFICATIONS');
    expect(text).not.toContain('EXPERIÊNCIA');
  });

  it('omite seções vazias', () => {
    const text = resumeToPlainText({ ...SAMPLE_RESUME, projects: [], certifications: [] });
    expect(text).not.toContain('PROJETOS');
    expect(text).not.toContain('CERTIFICAÇÕES');
  });

  it('gera texto que o próprio scorer reconhece como estruturado', () => {
    const score = evaluateAtsScore(resumeToPlainText(SAMPLE_RESUME));
    expect(score.sections).toBe(25);
    expect(score.contact).toBeGreaterThan(0);
  });
});
