/** Lê um corpo Server-Sent Events do Gemini e devolve apenas os trechos de texto gerados. */
export async function* readGeminiSse(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  const extract = function* (event: string) {
    for (const line of event.split(/\r?\n/)) {
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      try {
        const json = JSON.parse(payload);
        const parts: Array<{ text?: string }> = json?.candidates?.[0]?.content?.parts ?? [];
        for (const part of parts) if (part.text) yield part.text;
      } catch {
        // evento malformado: ignora
      }
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let match: RegExpMatchArray | null;
      while ((match = buffer.match(/\r?\n\r?\n/)) && match.index !== undefined) {
        const event = buffer.slice(0, match.index);
        buffer = buffer.slice(match.index + match[0].length);
        yield* extract(event);
      }
    }
    buffer += decoder.decode();
    if (buffer.trim()) yield* extract(buffer);
  } finally {
    reader.releaseLock();
  }
}
