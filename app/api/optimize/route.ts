import { NextRequest } from 'next/server';
import { describeAiError, errorResponse, logEvent, readJsonBody } from '@/lib/api-helpers';
import { evaluateAtsScore } from '@/lib/ats-scorer';
import { streamJson } from '@/lib/gemini';
import { buildOptimizePrompt, SYSTEM_INSTRUCTION } from '@/lib/prompt';
import { getClientIp } from '@/lib/rate-limit';
import { optimizeLimiter } from '@/lib/rate-limiters';
import { resumeToPlainText } from '@/lib/resume-text';
import type { AnalysisResult } from '@/lib/resume-types';
import { parseOptimizeJson, optimizeRequestSchema } from '@/lib/schemas';
import { encodeEvent, type StreamEvent } from '@/lib/stream-protocol';

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  const input = optimizeRequestSchema.safeParse(await readJsonBody(req));
  if (!input.success) {
    return errorResponse(input.error.issues[0]?.message ?? 'Dados inválidos.', 400, 'VALIDATION');
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('[optimize] GEMINI_API_KEY não configurada.');
    return errorResponse('O serviço de IA não está configurado no servidor.', 500, 'NOT_CONFIGURED');
  }

  // Cada requisição válida conta no limite, inclusive as que falham na IA,
  // para que falhas forçadas não virem uma forma de contornar o controle.
  const limit = await optimizeLimiter.check(getClientIp(req.headers));
  if (!limit.allowed) {
    return errorResponse(
      'Limite de otimizações por hora atingido. Tente novamente mais tarde.',
      429,
      'RATE_LIMITED',
      { 'Retry-After': String(limit.retryAfterSeconds) }
    );
  }

  const { resumeText, jobDescription, language } = input.data;
  const prompt = buildOptimizePrompt(resumeText, jobDescription, language);

  // Erros antes do primeiro byte (credencial, modelos indisponíveis) viram respostas
  // HTTP normais. Depois que o stream começa, viram um evento "error".
  let opened: Awaited<ReturnType<typeof streamJson>>;
  try {
    opened = await streamJson(apiKey, SYSTEM_INSTRUCTION, prompt);
  } catch (error) {
    const { message, status, code } = describeAiError(error);
    logEvent('optimize', { status, ms: Date.now() - startedAt, language });
    return errorResponse(message, status, code);
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: StreamEvent) => controller.enqueue(encoder.encode(encodeEvent(event)));
      let raw = '';
      let firstChunkMs: number | null = null;

      try {
        for await (const chunk of opened.chunks) {
          firstChunkMs ??= Date.now() - startedAt;
          raw += chunk;
          send({ type: 'delta', text: chunk });
        }

        const ai = parseOptimizeJson(raw);
        if (!ai.optimizedResume.fullName && ai.optimizedResume.experience.length === 0) {
          throw new SyntaxError('A IA retornou um currículo vazio.');
        }

        // Os dois scores usam exatamente o mesmo algoritmo determinístico.
        // O valor "depois" é mostrado como está, mesmo se for menor que o "antes".
        const breakdownBefore = evaluateAtsScore(resumeText, jobDescription);
        const breakdownAfter = evaluateAtsScore(
          resumeToPlainText(ai.optimizedResume, language),
          jobDescription
        );

        const result: AnalysisResult = {
          language,
          atsScoreBefore: breakdownBefore.total,
          atsScoreAfter: breakdownAfter.total,
          breakdownBefore,
          breakdownAfter,
          matchedKeywords: ai.matchedKeywords,
          missingKeywords: ai.missingKeywords,
          improvements: ai.improvements,
          rewrites: ai.rewrites,
          optimizedResume: ai.optimizedResume,
          kit: null,
        };
        send({ type: 'result', data: result });

        logEvent('optimize', {
          status: 200,
          model: opened.model,
          language,
          ms: Date.now() - startedAt,
          firstChunkMs,
          resumeChars: resumeText.length,
          jobChars: jobDescription.length,
          scoreBefore: breakdownBefore.total,
          scoreAfter: breakdownAfter.total,
        });
      } catch (error) {
        const { message, status, code } = describeAiError(error);
        send({ type: 'error', error: message, code });
        logEvent('optimize', { status, model: opened.model, ms: Date.now() - startedAt, language });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Accel-Buffering': 'no',
      'X-RateLimit-Remaining': String(limit.remaining),
      'X-Model-Used': opened.model,
    },
  });
}
