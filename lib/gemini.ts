import 'server-only';

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const REQUEST_TIMEOUT_MS = 25_000;

const DEFAULT_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.5-flash'];

/** Modelos em ordem de prioridade. Configurável via GEMINI_MODELS="modelo-a,modelo-b". */
export function getConfiguredModels(): string[] {
  const fromEnv = process.env.GEMINI_MODELS?.split(',')
    .map((m) => m.trim())
    .filter(Boolean);
  return fromEnv?.length ? fromEnv : DEFAULT_MODELS;
}

export class GeminiAuthError extends Error {
  constructor(public status: number) {
    super(`Gemini recusou a credencial (HTTP ${status})`);
    this.name = 'GeminiAuthError';
  }
}

export class GeminiUnavailableError extends Error {
  constructor(public attempts: string[]) {
    super(`Nenhum modelo Gemini respondeu: ${attempts.join(' | ')}`);
    this.name = 'GeminiUnavailableError';
  }
}

type Attempt = { ok: true; text: string } | { ok: false; status: number; reason: string };

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// A chave vai no header x-goog-api-key, nunca na URL, para não vazar em logs de proxy/CDN.
function authHeaders(apiKey: string): HeadersInit {
  return { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey };
}

async function discoverFlashModels(apiKey: string): Promise<string[]> {
  try {
    const res = await fetch(`${API_BASE}/models`, {
      headers: authHeaders(apiKey),
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) return [];

    const data: { models?: Array<{ name?: string; supportedGenerationMethods?: string[] }> } =
      await res.json();

    return (data.models ?? [])
      .filter(
        (m) =>
          m.name &&
          m.supportedGenerationMethods?.includes('generateContent') &&
          /flash/i.test(m.name) &&
          !/image|audio|tts|embedding|thinking/i.test(m.name)
      )
      .map((m) => m.name!.replace(/^models\//, ''));
  } catch {
    return [];
  }
}

async function generateWithModel(
  apiKey: string,
  model: string,
  systemInstruction: string,
  prompt: string
): Promise<Attempt> {
  try {
    const response = await fetch(`${API_BASE}/models/${model}:generateContent`, {
      method: 'POST',
      headers: authHeaders(apiKey),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.25,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      console.warn(`[gemini] ${model} falhou [${response.status}]`, body);
      // Chave inválida chega como HTTP 400 com o código API_KEY_INVALID
      const status =
        response.status === 400 && /API_KEY_INVALID|API key not valid/i.test(body)
          ? 401
          : response.status;
      return { ok: false, status, reason: `HTTP ${response.status}` };
    }

    const data = await response.json();
    const text: unknown = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof text !== 'string' || !text.trim()) {
      return { ok: false, status: 502, reason: 'resposta vazia' };
    }
    return { ok: true, text };
  } catch (err) {
    if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      return { ok: false, status: 504, reason: 'timeout' };
    }
    console.warn(`[gemini] erro de rede em ${model}`, err);
    return { ok: false, status: 502, reason: 'erro de rede' };
  }
}

/**
 * Gera conteúdo com fallback:
 * 1. tenta os modelos configurados em ordem;
 * 2. se todos falharem por indisponibilidade, descobre outros modelos Flash ativos na chave;
 * 3. em caso de 503 (pico de demanda), faz uma última tentativa no modelo principal.
 */
export async function generateJson(
  apiKey: string,
  systemInstruction: string,
  prompt: string
): Promise<{ text: string; model: string }> {
  const models = getConfiguredModels();
  const attempts: string[] = [];
  const tried = new Set<string>();

  const run = async (model: string) => {
    tried.add(model);
    const res = await generateWithModel(apiKey, model, systemInstruction, prompt);
    if (res.ok) return res.text;
    if (res.status === 401 || res.status === 403) throw new GeminiAuthError(res.status);
    attempts.push(`${model}: ${res.reason}`);
    return null;
  };

  for (const [i, model] of models.entries()) {
    if (i > 0) await sleep(700);
    const text = await run(model);
    if (text) return { text, model };
  }

  const discovered = (await discoverFlashModels(apiKey)).filter((m) => !tried.has(m)).slice(0, 3);
  for (const model of discovered) {
    await sleep(700);
    const text = await run(model);
    if (text) return { text, model };
  }

  if (attempts.some((a) => a.includes('503'))) {
    await sleep(1_500);
    const res = await generateWithModel(apiKey, models[0], systemInstruction, prompt);
    if (res.ok) return { text: res.text, model: models[0] };
    attempts.push(`${models[0]} (retry): ${res.reason}`);
  }

  throw new GeminiUnavailableError(attempts);
}
