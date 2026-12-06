import type { AnalysisResult, CandidateKit, Language, StructuredResume } from './resume-types';
import { readNdjson } from './stream-protocol';

export class ApiError extends Error {
  constructor(
    message: string,
    public code: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function errorFrom(response: Response): Promise<ApiError> {
  const data = await response.json().catch(() => ({}));
  return new ApiError(data.error || `HTTP ${response.status}`, data.code || 'INTERNAL');
}

async function post(url: string, body: unknown): Promise<Response> {
  try {
    return await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Network error', 'NETWORK');
  }
}

/**
 * Chama /api/optimize e repassa cada trecho gerado pela IA para onDelta,
 * permitindo mostrar o currículo sendo escrito em tempo real.
 */
export async function optimizeResume(
  input: { resumeText: string; jobDescription: string; language: Language },
  onDelta: (text: string) => void
): Promise<AnalysisResult> {
  const response = await post('/api/optimize', input);
  if (!response.ok) throw await errorFrom(response);
  if (!response.body) throw new ApiError('Empty response', 'INTERNAL');

  for await (const event of readNdjson(response.body)) {
    if (event.type === 'delta') onDelta(event.text);
    else if (event.type === 'result') return event.data;
    else if (event.type === 'error') throw new ApiError(event.error, event.code || 'INTERNAL');
  }
  throw new ApiError('Stream ended without a result', 'AI_BAD_FORMAT');
}

export async function generateKit(input: {
  resume: StructuredResume;
  jobDescription: string;
  language: Language;
}): Promise<CandidateKit> {
  const response = await post('/api/kit', input);
  if (!response.ok) throw await errorFrom(response);
  return response.json();
}
