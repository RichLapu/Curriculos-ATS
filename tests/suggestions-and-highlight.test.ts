import { describe, expect, it } from 'vitest';
import { analyzeResume, splitByTerms } from '@/lib/ats-scorer';
import { getSuggestions } from '@/lib/ats-suggestions';
import { STRONG_RESUME, WEAK_RESUME } from './fixtures';

const ids = (text: string, job = '') =>
  getSuggestions(analyzeResume(text, job).checks, job.trim().length > 0).map((s) => s.id);

describe('analyzeResume', () => {
  it('expõe os sinais usados no cálculo', () => {
    const { checks, breakdown } = analyzeResume(STRONG_RESUME, 'React, Kubernetes e Terraform');
    expect(checks.hasEmail && checks.hasPhone && checks.hasLinks).toBe(true);
    expect(checks.matchedTerms).toEqual(expect.arrayContaining(['react', 'kubernetes']));
    expect(checks.missingTerms).toEqual(['terraform']);
    expect(breakdown.total).toBeGreaterThan(0);
  });
});

describe('getSuggestions', () => {
  it('aponta o que falta em um currículo fraco, do maior impacto para o menor', () => {
    const list = getSuggestions(analyzeResume(WEAK_RESUME).checks, false);
    const found = list.map((s) => s.id);
    expect(found).toEqual(
      expect.arrayContaining(['missingEmail', 'missingLinks', 'missingPhone', 'fewMetrics', 'noJobDescription'])
    );
    const impacts = list.map((s) => s.impact);
    expect(impacts).toEqual([...impacts].sort((a, b) => b - a));
  });

  it('não reclama de contato e seções em um currículo completo', () => {
    const found = ids(STRONG_RESUME, 'React Node.js AWS');
    for (const id of ['missingEmail', 'missingPhone', 'missingLinks', 'missingExperience', 'missingEducation']) {
      expect(found).not.toContain(id);
    }
  });

  it('lista os termos da vaga que faltam quando a cobertura é baixa', () => {
    const list = getSuggestions(
      analyzeResume(STRONG_RESUME, 'Salesforce, Apex, Visualforce, SOQL e Tableau').checks,
      true
    );
    const tip = list.find((s) => s.id === 'missingJobTerms');
    expect(tip?.params?.terms).toContain('salesforce');
  });
});

describe('splitByTerms', () => {
  it('marca os termos preservando o texto original, com acentos e maiúsculas', () => {
    const segments = splitByTerms('Gestão de APIs em Node.js e React.', ['gestao', 'node.js', 'react']);
    expect(segments.map((s) => s.text).join('')).toBe('Gestão de APIs em Node.js e React.');
    expect(segments.filter((s) => s.match).map((s) => s.text)).toEqual(['Gestão', 'Node.js', 'React']);
  });

  it('não marca substrings (java dentro de javascript)', () => {
    expect(splitByTerms('JavaScript', ['java']).some((s) => s.match)).toBe(false);
  });

  it('prefere o termo mais longo quando há sobreposição', () => {
    const matches = splitByTerms('Experiência com React Native', ['react', 'react native'])
      .filter((s) => s.match)
      .map((s) => s.text);
    expect(matches).toEqual(['React Native']);
  });

  it('devolve o texto inteiro quando não há termos', () => {
    expect(splitByTerms('texto', [])).toEqual([{ text: 'texto', match: false }]);
    expect(splitByTerms('', ['x'])).toEqual([]);
  });
});
