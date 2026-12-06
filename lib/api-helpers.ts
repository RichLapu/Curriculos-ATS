import 'server-only';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { GeminiAuthError, GeminiUnavailableError } from './gemini';

/** Códigos estáveis para o cliente traduzir a mensagem no idioma da interface. */
export type ApiErrorCode =
  | 'INVALID_BODY'
  | 'VALIDATION'
  | 'NOT_CONFIGURED'
  | 'RATE_LIMITED'
  | 'AI_AUTH'
  | 'AI_UNAVAILABLE'
  | 'AI_BAD_FORMAT'
  | 'INTERNAL';

export function errorResponse(
  message: string,
  status: number,
  code: ApiErrorCode,
  headers?: HeadersInit
) {
  return NextResponse.json({ error: message, code }, { status, headers });
}

/** Log estruturado em uma linha JSON: fácil de filtrar nos logs da Vercel. */
export function logEvent(event: string, data: Record<string, unknown>) {
  console.log(JSON.stringify({ event, at: new Date().toISOString(), ...data }));
}

/** Converte erros da IA em mensagens seguras para o usuário (detalhes ficam só no log). */
export function describeAiError(error: unknown): {
  message: string;
  status: number;
  code: ApiErrorCode;
} {
  if (error instanceof GeminiAuthError) {
    console.error('[ai]', error.message);
    return { message: 'O serviço de IA recusou a credencial configurada no servidor.', status: 502, code: 'AI_AUTH' };
  }
  if (error instanceof GeminiUnavailableError) {
    console.error('[ai]', error.message);
    return {
      message: 'Os modelos de IA estão sobrecarregados no momento. Tente novamente em alguns segundos.',
      status: 503,
      code: 'AI_UNAVAILABLE',
    };
  }
  if (error instanceof SyntaxError || error instanceof ZodError) {
    console.error('[ai] resposta fora do formato esperado', error);
    return { message: 'A IA retornou uma resposta em formato inesperado. Tente novamente.', status: 502, code: 'AI_BAD_FORMAT' };
  }
  console.error('[ai] erro interno', error);
  return {
    message: 'Erro interno ao processar a solicitação. Tente novamente.',
    status: 500,
    code: 'INTERNAL',
  };
}

export async function readJsonBody(req: Request): Promise<unknown | undefined> {
  try {
    return await req.json();
  } catch {
    return undefined;
  }
}
