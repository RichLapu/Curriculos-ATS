import { useEffect, useState } from 'react';

const TICK_MS = 300;

/**
 * Curva assintótica usada enquanto a IA ainda não começou a responder
 * (não há progresso real para medir nessa fase).
 */
export function progressAt(elapsedMs: number): number {
  const t = Math.max(0, elapsedMs);
  return 10 + 85 * (1 - Math.exp(-t / 6000));
}

export type StreamPhase = 'resume' | 'keywords' | 'done';

/**
 * Progresso real a partir do stream: antes do primeiro trecho, avança pelo tempo
 * (até ~28%); depois, pela quantidade de texto recebida em relação ao esperado.
 */
export function computeProgress(
  elapsedMs: number,
  streamedChars: number,
  expectedChars: number,
  phase: StreamPhase
): { progress: number; stepIndex: number } {
  if (streamedChars === 0) {
    return { progress: Math.min(28, progressAt(elapsedMs)), stepIndex: 0 };
  }
  const ratio = Math.min(1, streamedChars / Math.max(1, expectedChars));
  const byPhase = phase === 'done' ? 88 : phase === 'keywords' ? 78 : 30;
  const progress = Math.min(97, Math.max(byPhase, 30 + 62 * ratio));
  const stepIndex = phase === 'resume' ? 1 : phase === 'keywords' ? 2 : 3;
  return { progress, stepIndex };
}

export function useOptimizationProgress(
  startedAt: number | null,
  streamedChars: number,
  expectedChars: number,
  phase: StreamPhase
) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (startedAt === null) return;
    const interval = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(interval);
  }, [startedAt]);

  if (startedAt === null) return { progress: 0, stepIndex: 0 };
  return computeProgress(now - startedAt, streamedChars, expectedChars, phase);
}
