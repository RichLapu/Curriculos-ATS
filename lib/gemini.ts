import 'server-only';
import { readGeminiSse } from './sse';

// Sobrescrevível apenas para testes E2E, que apontam para um servidor Gemini simulado
const API_BASE = process.env.GEMINI_API_BASE || 'https://generativelanguage.googleapis.com/v1beta';
const CONNECT_TIMEOUT_MS = 25_000;
const STREAM_TIMEOUT_MS = 55_000;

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

type Failure = { ok: false; status: number; reason: string };

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// A chave vai no header x-goog-api-key, nunca na URL, para não vazar em logs de proxy/CDN.
function authHeaders(apiKey: string): HeadersInit {
  return { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey };
}

function requestBody(systemInstruction: string, prompt: string, temperature: number) {
  return JSON.stringify({
    systemInstruction: { parts: [{ text: systemInstruction }] },
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature, responseMimeType: 'application/json' },
  });
}

async function toFailure(model: string, response: Response): Promise<Failure> {
  const body = await response.text().catch(() => '');
  console.warn(`[gemini] ${model} falhou [${response.status}]`, body.slice(0, 500));
  // Chave inválida chega como HTTP 400 com o código API_KEY_INVALID
  const status =
    response.status === 400 && /API_KEY_INVALID|API key not valid/i.test(body) ? 401 : response.status;
  return { ok: false, status, reason: `HTTP ${response.status}` };
}

function errorToFailure(model: string, err: unknown): Failure {
  if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
    return { ok: false, status: 504, reason: 'timeout' };
  }
  console.warn(`[gemini] erro de rede em ${model}`, err);
  return { ok: false, status: 502, reason: 'erro de rede' };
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

/**
 * Executa uma tentativa por modelo com fallback:
 * 1. modelos configurados, em ordem;
 * 2. outros modelos Flash ativos na chave (descobertos via API);
 * 3. em caso de 503 (pico de demanda), uma última tentativa no modelo principal.
 * Credencial recusada interrompe na hora, pois nenhum modelo vai aceitá-la.
 */
async function withModelFallback<T>(
  apiKey: string,
  attempt: (model: string) => Promise<{ ok: true; value: T } | Failure>
): Promise<{ value: T; model: string }> {
  const models = getConfiguredModels();
  const attempts: string[] = [];
  const tried = new Set<string>();

  const run = async (model: string, label = model) => {
    tried.add(model);
    const res = await attempt(model);
    if (res.ok) return res;
    if (res.status === 401 || res.status === 403) throw new GeminiAuthError(res.status);
    attempts.push(`${label}: ${res.reason}`);
    return null;
  };

  for (const [i, model] of models.entries()) {
    if (i > 0) await sleep(700);
    const res = await run(model);
    if (res) return { value: res.value, model };
  }

  const discovered = (await discoverFlashModels(apiKey)).filter((m) => !tried.has(m)).slice(0, 3);
  for (const model of discovered) {
    await sleep(700);
    const res = await run(model);
    if (res) return { value: res.value, model };
  }

  if (attempts.some((a) => a.includes('503'))) {
    await sleep(1_500);
    const res = await run(models[0], `${models[0]} (retry)`);
    if (res) return { value: res.value, model: models[0] };
  }

  throw new GeminiUnavailableError(attempts);
}

/** Gera a resposta inteira de uma vez (usado na carta e no LinkedIn, que são curtos). */
export async function generateJson(
  apiKey: string,
  systemInstruction: string,
  prompt: string
): Promise<{ text: string; model: string }> {
  const { value, model } = await withModelFallback(apiKey, async (model) => {
    try {
      const response = await fetch(`${API_BASE}/models/${model}:generateContent`, {
        method: 'POST',
        headers: authHeaders(apiKey),
        signal: AbortSignal.timeout(CONNECT_TIMEOUT_MS),
        body: requestBody(systemInstruction, prompt, 0.4),
      });
      if (!response.ok) return toFailure(model, response);

      const data = await response.json();
      const text: unknown = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof text !== 'string' || !text.trim()) {
        return { ok: false, status: 502, reason: 'resposta vazia' };
      }
      return { ok: true, value: text };
    } catch (err) {
      return errorToFailure(model, err);
    }
  });
  return { text: value, model };
}

/**
 * Abre um stream de geração com fallback entre modelos. O fallback só acontece
 * antes do primeiro byte: depois que o stream começa, a resposta segue com o mesmo modelo.
 */
export async function streamJson(
  apiKey: string,
  systemInstruction: string,
  prompt: string
): Promise<{ chunks: AsyncGenerator<string>; model: string }> {
  const { value, model } = await withModelFallback(apiKey, async (model) => {
    const controller = new AbortController();
    const connectTimer = setTimeout(() => controller.abort(), CONNECT_TIMEOUT_MS);
    try {
      const response = await fetch(`${API_BASE}/models/${model}:streamGenerateContent?alt=sse`, {
        method: 'POST',
        headers: authHeaders(apiKey),
        signal: controller.signal,
        body: requestBody(systemInstruction, prompt, 0.25),
      });
      clearTimeout(connectTimer);
      if (!response.ok || !response.body) return toFailure(model, response);

      // Limite total para o stream não ultrapassar o maxDuration da função
      const streamTimer = setTimeout(() => controller.abort(), STREAM_TIMEOUT_MS);
      const body = response.body;
      const chunks = (async function* () {
        try {
          yield* readGeminiSse(body);
        } finally {
          clearTimeout(streamTimer);
        }
      })();
      return { ok: true, value: chunks };
    } catch (err) {
      clearTimeout(connectTimer);
      return errorToFailure(model, err);
    }
  });
  return { chunks: value, model };
}
