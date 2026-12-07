import { NextRequest, NextResponse } from 'next/server';
import { describeAiError, errorResponse, logEvent, readJsonBody } from '@/lib/api-helpers';
import { generateJson } from '@/lib/gemini';
import { buildKitPrompt, SYSTEM_INSTRUCTION } from '@/lib/prompt';
import { getClientIp } from '@/lib/rate-limit';
import { kitLimiter } from '@/lib/rate-limiters';
import type { CandidateKit } from '@/lib/resume-types';
import { kitRequestSchema, parseKitJson } from '@/lib/schemas';

export const maxDuration = 60;

/** Gera carta de apresentação e textos do LinkedIn a partir do currículo já otimizado. */
export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  const input = kitRequestSchema.safeParse(await readJsonBody(req));
  if (!input.success) {
    return errorResponse(input.error.issues[0]?.message ?? 'Dados inválidos.', 400, 'VALIDATION');
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('[kit] GEMINI_API_KEY não configurada.');
    return errorResponse('O serviço de IA não está configurado no servidor.', 500, 'NOT_CONFIGURED');
  }

  const limit = await kitLimiter.check(getClientIp(req.headers));
  if (!limit.allowed) {
    return errorResponse('Limite de gerações por hora atingido. Tente novamente mais tarde.', 429, 'RATE_LIMITED', {
      'Retry-After': String(limit.retryAfterSeconds),
    });
  }

  const { resume, jobDescription, language } = input.data;
  try {
    const { text, model } = await generateJson(
      apiKey,
      SYSTEM_INSTRUCTION,
      buildKitPrompt(resume, jobDescription, language)
    );
    const kit: CandidateKit = parseKitJson(text);
    logEvent('kit', { status: 200, model, language, ms: Date.now() - startedAt });
    return NextResponse.json(kit, {
      headers: { 'X-RateLimit-Remaining': String(limit.remaining), 'X-Model-Used': model },
    });
  } catch (error) {
    const { message, status, code } = describeAiError(error);
    logEvent('kit', { status, language, ms: Date.now() - startedAt });
    return errorResponse(message, status, code);
  }
}
