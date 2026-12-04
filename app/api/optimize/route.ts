import { NextRequest, NextResponse } from 'next/server';
import { evaluateAtsScore, resumeToPlainText } from '@/lib/ats-scorer';

// Aumenta o tempo máximo de execução da função serverless na Vercel (até 60s)
export const maxDuration = 60;

const rateLimitMap = new Map<string, { count: number; timestamp: number }>();
const LIMIT = 15;
const WINDOW_MS = 60 * 60 * 1000;

const MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function callGeminiWithRetry(apiKey: string, prompt: string) {
  let lastStatus = 503;

  for (let i = 0; i < MODELS.length; i++) {
    const model = MODELS[i];
    try {
      console.log(`[ATS] Tentativa ${i + 1}/${MODELS.length} com modelo: ${model}...`);

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(14000),
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.25,
              responseMimeType: 'application/json',
            },
          }),
        }
      );

      if (response.ok) {
        console.log(`[ATS] Sucesso com ${model}.`);
        return await response.json();
      }

      lastStatus = response.status;
      const errBody = await response.text();
      console.warn(`[ATS] ${model} falhou [${response.status}]:`, errBody);

      // Se for erro de chave inválida (400/403), interrompe imediatamente
      if (response.status === 400 || response.status === 403) {
        throw new Error(`INVALID_API_KEY:${response.status}`);
      }

      // Aguarda 1.2s antes de tentar o próximo modelo em caso de 429, 503 ou 404
      if (i < MODELS.length - 1) {
        await sleep(1200);
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.message.startsWith('INVALID_API_KEY')) {
        throw err;
      }

      if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
        console.warn(`[ATS] Timeout em ${model}. Tentando fallback...`);
        lastStatus = 504;
        continue;
      }

      console.warn(`[ATS] Falha de conexão em ${model}:`, err);
      if (i < MODELS.length - 1) {
        await sleep(1000);
      }
    }
  }

  throw new Error(`SERVERS_BUSY:${lastStatus}`);
}

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for') ?? '127.0.0.1';
    const now = Date.now();
    const record = rateLimitMap.get(ip);

    if (record && now - record.timestamp < WINDOW_MS && record.count >= LIMIT) {
      return NextResponse.json(
        { error: 'Limite de otimizações por hora atingido. Tente novamente mais tarde.' },
        { status: 429 }
      );
    }

    const { resumeText, jobDescription = '', language = 'pt-BR' } = await req.json();

    if (!resumeText || resumeText.trim().length < 50) {
      return NextResponse.json(
        { error: 'O texto do currículo é muito curto para análise.' },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Chave GEMINI_API_KEY não configurada na Vercel.' },
        { status: 500 }
      );
    }

    const validLanguage: 'pt-BR' | 'en-US' = language === 'en-US' ? 'en-US' : 'pt-BR';
    const breakdownBefore = evaluateAtsScore(resumeText, jobDescription);

    const languageRules =
      validLanguage === 'en-US'
        ? `IDIOMA OBRIGATÓRIO: INGLÊS AMERICANO (EN-US).
TRADUZA INTEGRALMENTE TODOS OS TEXTOS DO CURRÍCULO, DA CARTA DE APRESENTAÇÃO ("coverLetter") E DO PERFIL LINKEDIN ("linkedinHeadline", "linkedinAbout") PARA INGLÊS PROFISSIONAL (incluindo cargos, bullets, meses/datas como "May 2022 – Present", cursos e localização como "Brazil"). NÃO deixe nenhuma frase em português nesses campos.
O array "improvements" deve ficar em português para o usuário entender o que foi ajustado.`
        : `IDIOMA OBRIGATÓRIO: PORTUGUÊS BRASILEIRO (PT-BR).
Escreva todo o currículo, a carta de apresentação e os textos do LinkedIn em português profissional e claro.`;

    const prompt = `
Você é um especialista sênior em Recrutamento Técnico e sistemas ATS (Gupy, Workday, Greenhouse, Lever).
Reescreva o currículo abaixo otimizado para máxima pontuação em filtros ATS, mantendo total veracidade dos fatos:
- Garanta cabeçalho completo com nome, título profissional claro e contatos/links.
- Use verbos de ação fortes no início de cada bullet point das experiências e termine cada bullet com ponto final.
- Preserve todos os números, métricas e indicadores técnicos reais presentes no currículo original.
- Extraia e organize os projetos relevantes mencionados no currículo no array "projects" (se não houver projetos explícitos, retorne array vazio []).
- Liste em "matchedKeywords" as palavras-chave técnicas incluídas e em "missingKeywords" até 8 palavras-chave importantes da vaga ou do mercado que estão ausentes no currículo original (para o candidato avaliar adicionar).
- Gere também uma carta de apresentação objetiva ("coverLetter", 3 parágrafos curtos prontos para enviar ao recrutador), uma Headline otimizada para LinkedIn ("linkedinHeadline", máx. 220 caracteres) e um resumo "Sobre" para LinkedIn ("linkedinAbout", 2 parágrafos estratégicos).

${languageRules}

${jobDescription ? `DESCRIÇÃO DA VAGA ALVO:\n${jobDescription}\n` : ''}

CURRÍCULO ORIGINAL:
${resumeText}

Retorne APENAS um JSON válido (sem markdown \`\`\`json) seguindo exatamente esta estrutura:
{
  "matchedKeywords": string[],
  "missingKeywords": string[],
  "improvements": string[],
  "coverLetter": string,
  "linkedinHeadline": string,
  "linkedinAbout": string,
  "optimizedResume": {
    "fullName": string,
    "title": string,
    "contact": string,
    "summary": string,
    "skills": string[],
    "experience": [
      {
        "role": string,
        "company": string,
        "period": string,
        "bullets": string[]
      }
    ],
    "projects": [
      {
        "name": string,
        "stack": string,
        "url": string,
        "description": string
      }
    ],
    "education": [
      {
        "degree": string,
        "institution": string,
        "year": string
      }
    ],
    "certifications": string[]
  }
}
`;

    const data = await callGeminiWithRetry(apiKey, prompt);
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      throw new Error('Resposta vazia retornada pelo modelo de IA.');
    }

    const parsed = JSON.parse(rawText);

    const optimizedPlainText = resumeToPlainText(parsed.optimizedResume, validLanguage);
    const breakdownAfter = evaluateAtsScore(optimizedPlainText, jobDescription);

    if (record && now - record.timestamp < WINDOW_MS) {
      record.count += 1;
    } else {
      rateLimitMap.set(ip, { count: 1, timestamp: now });
    }

    return NextResponse.json({
      atsScoreBefore: breakdownBefore.total,
      atsScoreAfter: Math.max(breakdownBefore.total, breakdownAfter.total),
      breakdownBefore,
      breakdownAfter,
      matchedKeywords: parsed.matchedKeywords || [],
      missingKeywords: parsed.missingKeywords || [],
      improvements: parsed.improvements || [],
      coverLetter: parsed.coverLetter || '',
      linkedinHeadline: parsed.linkedinHeadline || '',
      linkedinAbout: parsed.linkedinAbout || '',
      optimizedResume: {
        ...parsed.optimizedResume,
        projects: parsed.optimizedResume?.projects || [],
      },
    });
  } catch (error: unknown) {
    if (error instanceof Error && error.message.startsWith('INVALID_API_KEY')) {
      return NextResponse.json(
        { error: 'Chave GEMINI_API_KEY inválida ou sem permissão na Vercel.' },
        { status: 403 }
      );
    }

    if (error instanceof Error && error.message.startsWith('SERVERS_BUSY')) {
      const status = error.message.split(':')[1];
      if (status === '429') {
        return NextResponse.json(
          { error: 'Limite temporário de requisições da API Gemini atingido. Aguarde 15 segundos e tente novamente.' },
          { status: 429 }
        );
      }
      return NextResponse.json(
        { error: 'Os servidores de IA estão congestionados no momento. Tente novamente em alguns segundos.' },
        { status: 503 }
      );
    }

    console.error('[ATS] Erro interno:', error);
    return NextResponse.json(
      { error: 'Erro interno ao processar a solicitação.' },
      { status: 500 }
    );
  }
}