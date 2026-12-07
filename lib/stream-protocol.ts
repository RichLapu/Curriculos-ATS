import type { AnalysisResult } from './resume-types';

/**
 * Protocolo da rota /api/optimize: NDJSON (um evento JSON por linha).
 * - delta:  trecho de texto bruto gerado pela IA (JSON parcial do currículo)
 * - result: resposta final validada, com os scores calculados no servidor
 * - error:  falha depois que o stream já começou
 */
export type StreamEvent =
  | { type: 'delta'; text: string }
  | { type: 'result'; data: AnalysisResult }
  | { type: 'error'; error: string; code?: string };

export function encodeEvent(event: StreamEvent): string {
  return `${JSON.stringify(event)}\n`;
}

/** Lê um corpo NDJSON e emite cada evento assim que a linha chega completa. */
export async function* readNdjson(body: ReadableStream<Uint8Array>): AsyncGenerator<StreamEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let newline: number;
      while ((newline = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, newline).trim();
        buffer = buffer.slice(newline + 1);
        if (line) yield JSON.parse(line) as StreamEvent;
      }
    }
    const rest = (buffer + decoder.decode()).trim();
    if (rest) yield JSON.parse(rest) as StreamEvent;
  } finally {
    reader.releaseLock();
  }
}
