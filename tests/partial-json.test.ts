import { describe, expect, it } from 'vitest';
import { computeProgress } from '@/hooks/useOptimizationProgress';
import { cleanExtractedText } from '@/lib/file-extractor';
import { parsePartialJson } from '@/lib/partial-json';
import { streamPhase, toPartialResume } from '@/lib/partial-resume';
import { migrateResult } from '@/lib/storage';

const FULL = JSON.stringify({
  optimizedResume: {
    fullName: 'Ana Lima',
    title: 'Dev "Full-Stack"',
    experience: [{ role: 'Dev', company: 'X', period: '2020', bullets: ['Criei APIs.', 'Reduzi custos em 30%.'] }],
    skills: ['React', 'Node.js'],
  },
  matchedKeywords: ['react'],
  improvements: ['ok'],
});

describe('parsePartialJson', () => {
  it('interpreta qualquer prefixo do JSON sem lançar erro', () => {
    for (let i = 0; i <= FULL.length; i++) {
      expect(() => parsePartialJson(FULL.slice(0, i))).not.toThrow();
    }
  });

  it('devolve o objeto completo quando o JSON terminou', () => {
    expect(parsePartialJson(FULL)).toEqual(JSON.parse(FULL));
  });

  it('aproveita strings de valor incompletas', () => {
    expect(parsePartialJson('{"optimizedResume": {"fullName": "Ana Li')).toEqual({
      optimizedResume: { fullName: 'Ana Li' },
    });
  });

  it('descarta chaves incompletas e vírgulas pendentes', () => {
    expect(parsePartialJson('{"a": "x", "b')).toEqual({ a: 'x' });
    expect(parsePartialJson('{"a": "x",')).toEqual({ a: 'x' });
    expect(parsePartialJson('{"a": "x", "b":')).toEqual({ a: 'x' });
  });

  it('lida com aspas escapadas e escapes pela metade', () => {
    expect(parsePartialJson('{"t": "Dev \\"Full')).toEqual({ t: 'Dev "Full' });
    expect(parsePartialJson('{"t": "abc\\')).toEqual({ t: 'abc' });
  });

  it('fecha arrays e objetos aninhados', () => {
    expect(parsePartialJson('{"list": [{"b": ["x", "y')).toEqual({ list: [{ b: ['x', 'y'] }] });
  });

  it('ignora a cerca de markdown no início', () => {
    expect(parsePartialJson('```json\n{"a": 1}')).toEqual({ a: 1 });
  });

  it('o currículo parcial cresce de forma monotônica durante o stream', () => {
    let lastBullets = 0;
    for (let i = 0; i <= FULL.length; i += 7) {
      const resume = toPartialResume(parsePartialJson(FULL.slice(0, i)));
      const bullets = resume?.experience.flatMap((e) => e.bullets).join('').length ?? 0;
      expect(bullets).toBeGreaterThanOrEqual(lastBullets);
      lastBullets = bullets;
    }
  });
});

describe('toPartialResume / streamPhase', () => {
  it('normaliza campos ausentes e ignora tipos inesperados', () => {
    const r = toPartialResume({ optimizedResume: { fullName: 'Ana', skills: ['a', 1, null], experience: [null, {}] } });
    expect(r?.fullName).toBe('Ana');
    expect(r?.skills).toEqual(['a']);
    expect(r?.experience).toEqual([{ role: '', company: '', period: '', bullets: [] }]);
    expect(toPartialResume({})).toBeNull();
    expect(toPartialResume(undefined)).toBeNull();
  });

  it('identifica a fase da resposta pelas chaves já recebidas', () => {
    expect(streamPhase({ optimizedResume: {} })).toBe('resume');
    expect(streamPhase({ optimizedResume: {}, matchedKeywords: [] })).toBe('keywords');
    expect(streamPhase({ improvements: [] })).toBe('done');
  });
});

describe('computeProgress', () => {
  it('antes do primeiro trecho avança só pelo tempo, sem passar de 28%', () => {
    expect(computeProgress(60_000, 0, 1000, 'resume')).toEqual({ progress: 28, stepIndex: 0 });
  });

  it('depois usa o volume recebido e a fase da resposta', () => {
    const mid = computeProgress(0, 500, 1000, 'resume');
    expect(mid.stepIndex).toBe(1);
    expect(mid.progress).toBeCloseTo(61, 0);
    expect(computeProgress(0, 10, 1000, 'keywords').progress).toBeGreaterThanOrEqual(78);
    expect(computeProgress(0, 5000, 1000, 'done')).toEqual({ progress: 92, stepIndex: 3 });
  });
});

describe('cleanExtractedText', () => {
  it('normaliza quebras de linha e espaços sobrando', () => {
    expect(cleanExtractedText('  Nome \r\nCargo\t \n\n\n\nResumo  ')).toBe('Nome\nCargo\n\nResumo');
  });
});

describe('migrateResult', () => {
  it('move carta e LinkedIn do formato antigo para o campo kit', () => {
    const migrated = migrateResult({
      optimizedResume: { fullName: 'Ana' },
      coverLetter: 'Olá',
      linkedinHeadline: 'Dev',
      linkedinAbout: '',
    });
    expect(migrated?.kit).toEqual({ coverLetter: 'Olá', linkedinHeadline: 'Dev', linkedinAbout: '' });
    expect(migrated).not.toHaveProperty('coverLetter');
  });

  it('descarta resultados inválidos', () => {
    expect(migrateResult(null)).toBeNull();
    expect(migrateResult({ foo: 1 })).toBeNull();
  });
});
