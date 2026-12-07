import { describe, expect, it } from 'vitest';
import { evaluateAtsScore, extractJobTerms, matchTerms, SCORE_MAX } from '@/lib/ats-scorer';
import { STRONG_RESUME, WEAK_RESUME } from './fixtures';

describe('evaluateAtsScore', () => {
  it('retorna zero para texto vazio ou curto demais', () => {
    expect(evaluateAtsScore('').total).toBe(0);
    expect(evaluateAtsScore('curto').total).toBe(0);
  });

  it('é determinístico: a mesma entrada sempre gera a mesma nota', () => {
    const a = evaluateAtsScore(STRONG_RESUME, 'React Node.js AWS');
    const b = evaluateAtsScore(STRONG_RESUME, 'React Node.js AWS');
    expect(a).toEqual(b);
  });

  it('nunca ultrapassa o máximo de cada pilar nem 100 no total', () => {
    const score = evaluateAtsScore(STRONG_RESUME.repeat(5));
    expect(score.contact).toBeLessThanOrEqual(SCORE_MAX.contact);
    expect(score.sections).toBeLessThanOrEqual(SCORE_MAX.sections);
    expect(score.impactAndVerbs).toBeLessThanOrEqual(SCORE_MAX.impactAndVerbs);
    expect(score.keywords).toBeLessThanOrEqual(SCORE_MAX.keywords);
    expect(score.total).toBeLessThanOrEqual(100);
  });

  it('pontua um currículo estruturado bem acima de um currículo fraco', () => {
    const weak = evaluateAtsScore(WEAK_RESUME);
    const strong = evaluateAtsScore(STRONG_RESUME);
    expect(strong.total).toBeGreaterThan(weak.total + 30);
    expect(strong.total).toBeGreaterThanOrEqual(80);
  });

  it('dá nota máxima de contato com e-mail, telefone e link', () => {
    expect(evaluateAtsScore(STRONG_RESUME).contact).toBe(SCORE_MAX.contact);
    expect(evaluateAtsScore(WEAK_RESUME).contact).toBe(0);
  });

  it('reconhece títulos de seção espaçados extraídos de PDF', () => {
    const spaced = `${WEAK_RESUME}\nE X P E R I Ê N C I A\nF O R M A Ç Ã O`;
    expect(evaluateAtsScore(spaced).sections).toBeGreaterThan(evaluateAtsScore(WEAK_RESUME).sections);
  });

  it('aumenta o pilar de palavras-chave conforme a aderência à vaga', () => {
    const job = 'Procuramos pessoa com React, TypeScript, Node.js, PostgreSQL, Docker e AWS.';
    const unrelatedJob = 'Procuramos pessoa com Salesforce, Apex, Visualforce, SOQL, Tableau e SAP.';
    expect(evaluateAtsScore(STRONG_RESUME, job).keywords).toBe(SCORE_MAX.keywords);
    expect(evaluateAtsScore(STRONG_RESUME, unrelatedJob).keywords).toBeLessThan(5);
  });
});

describe('extractJobTerms', () => {
  it('remove acentos, pontuação de borda, números e palavras genéricas', () => {
    const terms = extractJobTerms('Experiência com Docker. Requisitos: Kubernetes, 3 anos de Python!');
    expect(terms).toEqual(expect.arrayContaining(['docker', 'kubernetes', 'python']));
    expect(terms).not.toContain('experiencia');
    expect(terms).not.toContain('requisitos');
    expect(terms).not.toContain('3');
    expect(terms).not.toContain('docker.');
  });

  it('mantém termos técnicos curtos e com símbolos', () => {
    const terms = extractJobTerms('Go, C#, C++, AWS, UX e SQL');
    expect(terms).toEqual(expect.arrayContaining(['go', 'c#', 'c++', 'aws', 'ux', 'sql']));
  });

  it('não duplica termos', () => {
    expect(extractJobTerms('React react REACT')).toEqual(['react']);
  });
});

describe('matchTerms', () => {
  it('compara palavras inteiras, sem falsos positivos por substring', () => {
    const { matched, missing } = matchTerms('Experiência com JavaScript, Google Cloud e programação reactive', [
      'java',
      'go',
      'react',
      'javascript',
    ]);
    expect(matched).toEqual(['javascript']);
    expect(missing).toEqual(['java', 'go', 'react']);
  });

  it('reconhece termos com símbolos e pontos', () => {
    const { matched } = matchTerms('Stack: C#, C++, Node.js e .NET', ['c#', 'c++', 'node.js', 'net']);
    expect(matched).toEqual(['c#', 'c++', 'node.js', 'net']);
  });

  it('não confunde C com C# ou C++', () => {
    expect(matchTerms('Experiência em C++', ['c#']).matched).toEqual([]);
  });

  it('ignora acentos e maiúsculas', () => {
    expect(matchTerms('GESTÃO de Projetos', ['gestao']).matched).toEqual(['gestao']);
  });

  it('aceita hífen ou espaço em termos compostos', () => {
    expect(matchTerms('Desenvolvedor Front End', ['front-end']).matched).toEqual(['front-end']);
  });
});
