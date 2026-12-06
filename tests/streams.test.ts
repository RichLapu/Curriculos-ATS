import { describe, expect, it } from 'vitest';
import { readGeminiSse } from '@/lib/sse';
import { encodeEvent, readNdjson, type StreamEvent } from '@/lib/stream-protocol';

/** Cria um stream que entrega o texto em pedaços arbitrários, como a rede faz. */
function streamOf(text: string, chunkSize: number): ReadableStream<Uint8Array> {
  const bytes = new TextEncoder().encode(text);
  let offset = 0;
  return new ReadableStream({
    pull(controller) {
      if (offset >= bytes.length) return controller.close();
      controller.enqueue(bytes.slice(offset, offset + chunkSize));
      offset += chunkSize;
    },
  });
}

async function collect<T>(gen: AsyncGenerator<T>): Promise<T[]> {
  const out: T[] = [];
  for await (const item of gen) out.push(item);
  return out;
}

const sseEvent = (text: string) =>
  `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] })}\r\n\r\n`;

describe('readGeminiSse', () => {
  it('extrai os trechos de texto mesmo com eventos cortados no meio', async () => {
    const body = sseEvent('{"optimizedResume": ') + sseEvent('{"fullName": "Ana"}') + sseEvent('}');
    for (const size of [1, 7, 64, 4096]) {
      const parts = await collect(readGeminiSse(streamOf(body, size)));
      expect(parts.join('')).toBe('{"optimizedResume": {"fullName": "Ana"}}');
    }
  });

  it('ignora eventos malformados e linhas que não são data', async () => {
    const body = ': keep-alive\n\ndata: {quebrado\n\n' + sseEvent('ok').replace(/\r/g, '');
    expect(await collect(readGeminiSse(streamOf(body, 5)))).toEqual(['ok']);
  });
});

describe('readNdjson', () => {
  it('reconstrói os eventos independentemente de onde a rede corta os bytes', async () => {
    const events: StreamEvent[] = [
      { type: 'delta', text: 'linha com\nquebra e acentuação' },
      { type: 'error', error: 'falhou' },
    ];
    const body = events.map(encodeEvent).join('');
    for (const size of [1, 3, 1000]) {
      expect(await collect(readNdjson(streamOf(body, size)))).toEqual(events);
    }
  });
});
