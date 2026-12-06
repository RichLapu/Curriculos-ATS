import { useEffect, useState } from 'react';

const TICK_MS = 300;
const START = 10;
const CEILING = 95;
const TIME_CONSTANT_MS = 6000;

/**
 * Progresso visual assintótico: avança rápido no início e desacelera perto de 95%,
 * já que a API não informa o andamento real. Recebe o instante de início
 * (ou null quando ocioso) e deriva o valor do tempo decorrido.
 */
export function progressAt(elapsedMs: number): number {
  const t = Math.max(0, elapsedMs);
  return START + (CEILING - START) * (1 - Math.exp(-t / TIME_CONSTANT_MS));
}

export function useOptimizationProgress(startedAt: number | null) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (startedAt === null) return;
    const interval = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(interval);
  }, [startedAt]);

  if (startedAt === null) return { progress: 0, stepIndex: 0 };

  const progress = progressAt(now - startedAt);
  const stepIndex = progress < 30 ? 0 : progress < 60 ? 1 : progress < 84 ? 2 : 3;
  return { progress, stepIndex };
}

export const PROGRESS_STEPS: Record<'pt-BR' | 'en-US', string[]> = {
  'pt-BR': [
    'Auditando estrutura e seções reconhecidas por robôs ATS...',
    'Reescrevendo experiências com verbos de ação e métricas...',
    'Alinhando palavras-chave e projetos com a vaga alvo...',
    'Montando Folha A4, Carta de Apresentação e LinkedIn...',
  ],
  'en-US': [
    'Scanning resume sections and ATS parsing structure...',
    'Translating & rewriting experiences with action verbs...',
    'Matching keywords and projects to target role...',
    'Building A4 layout, Cover Letter & LinkedIn profile...',
  ],
};
