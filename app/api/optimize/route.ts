import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { evaluateAtsScore } from '@/lib/ats-scorer';
import { GeminiAuthError, GeminiUnavailableError, generateJson } from '@/lib/gemini';
import { buildOptimizePrompt, SYSTEM_INSTRUCTION } from '@/lib/prompt';
import { createRateLimiter, getClientIp } from '@/lib/rate-limit';
import { resumeToPlainText } from '@/lib/resume-text';
import type { AnalysisResult } from '@/lib/resume-types';
import { optimizeRequestSchema, parseAiJson } from '@/lib/schemas';

export const maxDuration = 60;

const rateLimiter = createRateLimiter({
  limit: Number(process.env.RATE_LIMIT_PER_HOUR) || 15,
  windowMs: 60 * 60 * 1000,
});

function errorResponse(message: string, status: number, headers?: HeadersInit) {
  return NextResponse.json({ error: message }, { status, headers });
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorResponse('Corpo da requisição inválido.', 400);
  }

  const input = optimizeRequestSchema.safeParse(body);
  if (!input.success) {
    return errorResponse(input.error.issues[0]?.message ?? 'Dados inválidos.', 400);
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('[optimize] GEMINI_API_KEY não configurada.');
    return errorResponse('O serviço de IA não está configurado no servidor.', 500);
  }

  // Cada requisição válida conta no limite, inclusive as que falham na IA,
  // para que falhas forçadas não virem uma forma de contornar o controle.
  const limit = rateLimiter.check(getClientIp(req.headers));
  if (!limit.allowed) {
    return errorResponse(
      'Limite de otimizações por hora atingido. Tente novamente mais tarde.',
      429,
      { 'Retry-After': String(limit.retryAfterSeconds) }
    );
  }

  const { resumeText, jobDescription, language } = input.data;

  try {
    const prompt = buildOptimizePrompt(resumeText, jobDescription, language);
    const { text, model } = await generateJson(apiKey, SYSTEM_INSTRUCTION, prompt);
    const ai = parseAiJson(text);

    if (!ai.optimizedResume.fullName && ai.optimizedResume.experience.length === 0) {
      throw new Error('A IA retornou um currículo vazio.');
    }

    // Os dois scores usam exatamente o mesmo algoritmo determinístico.
    // O valor "depois" é mostrado como está, mesmo se for menor que o "antes".
    const breakdownBefore = evaluateAtsScore(resumeText, jobDescription);
    const breakdownAfter = evaluateAtsScore(
      resumeToPlainText(ai.optimizedResume, language),
      jobDescription
    );

    const result: AnalysisResult = {
      atsScoreBefore: breakdownBefore.total,
      atsScoreAfter: breakdownAfter.total,
      breakdownBefore,
      breakdownAfter,
      matchedKeywords: ai.matchedKeywords,
      missingKeywords: ai.missingKeywords,
      improvements: ai.improvements,
      coverLetter: ai.coverLetter,
      linkedinHeadline: ai.linkedinHeadline,
      linkedinAbout: ai.linkedinAbout,
      optimizedResume: ai.optimizedResume,
    };

    return NextResponse.json(result, {
      headers: {
        'X-RateLimit-Remaining': String(limit.remaining),
        'X-Model-Used': model,
      },
    });
  } catch (error) {
    if (error instanceof GeminiAuthError) {
      console.error('[optimize]', error.message);
      return errorResponse('O serviço de IA recusou a credencial configurada no servidor.', 502);
    }

    if (error instanceof GeminiUnavailableError) {
      console.error('[optimize]', error.message);
      return errorResponse(
        'Os modelos de IA estão sobrecarregados no momento. Tente novamente em alguns segundos.',
        503
      );
    }

    if (error instanceof SyntaxError || error instanceof ZodError) {
      console.error('[optimize] resposta da IA fora do formato esperado', error);
      return errorResponse('A IA retornou uma resposta em formato inesperado. Tente novamente.', 502);
    }

    console.error('[optimize] erro interno', error);
    return errorResponse('Erro interno ao processar a solicitação. Tente novamente.', 500);
  }
}
