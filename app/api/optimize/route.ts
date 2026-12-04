import { NextRequest, NextResponse } from 'next/server';
import { evaluateAtsScore, resumeToPlainText } from '@/lib/ats-scorer';

export const maxDuration = 60;

const rateLimitMap = new Map<string, { count: number; timestamp: number }>();
const LIMIT = 15;
const WINDOW_MS = 60 * 60 * 1000;

const MODELS = [
  'gemini-2.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-2.5-flash-lite',
  'gemini-3.8-flash',
];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function callGeminiWithRetry(apiKey: string, prompt: string) {
  const attemptsLog: string[] = [];

  for (let i = 0; i < MODELS.length; i++) {
    const model = MODELS[i];
    try {
      console.log(`[ATS] Tentativa ${i + 1}/${MODELS.length} com modelo: ${model}...`);

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(25000),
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

      const errBody = await response.text();
      console.warn(`[ATS] ${model} falhou [${response.status}]:`, errBody);
      attemptsLog.push(`${model}: HTTP ${response.status}`);

      if (response.status === 400 || response.status === 403) {
        throw new Error(`API_AUTH_ERROR:${response.status}`);
      }

      if (i < MODELS.length - 1) {
        await sleep(1000 * (i + 1));
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.message.startsWith('API_AUTH_ERROR')) {
        throw err;
      }

      if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
        console.warn(`[ATS] Timeout (25s) em ${model}. Tentando próximo modelo...`);
        attemptsLog.push(`${model}: Timeout 25s`);
        continue;
      }

      console.warn(`[ATS] Falha de conexão em ${model}:`, err);
      attemptsLog.push(`${model}: Erro de rede`);
      if (i < MODELS.length - 1) {
        await sleep(1000 * (i + 1));
      }
    }
  }

  throw new Error(`ALL_MODELS_FAILED|${attemptsLog.join(' | ')}`);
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
TRADUZA INTEGRALMENTE TODOS OS TEXTOS DO CURRÍCULO, DA CARTA DE APRESENTAÇÃO ("coverLetter") E DO PERFIL LINKEDIN ("linkedinHeadline", "linkedinAbout") PARA INGLÊS PROFISSIONAL (incluindo cargos, bullets, meses/datas como "May 2022 – Present", projetos, cursos e localização como "Brazil"). NÃO deixe nenhuma frase em português nesses campos.
O array "improvements" deve ficar em português.`
        : `IDIOMA OBRIGATÓRIO: PORTUGUÊS BRASILEIRO (PT-BR).
Escreva todo o currículo, a carta de apresentação e os textos do LinkedIn em português profissional e direto.`;

    const prompt = `
Você é um especialista sênior em Recrutamento Técnico e sistemas ATS (Gupy, Workday, Greenhouse, Lever).
Reescreva o currículo abaixo otimizado para máxima pontuação em filtros ATS, mantendo total veracidade dos fatos:
- Cabeçalho completo com nome, título profissional claro e contatos/links.
- Use verbos de ação fortes no início de cada bullet point das experiências e termine cada bullet com ponto final.
- Preserve todos os números, métricas e indicadores técnicos reais do currículo original.
- Extraia os projetos relevantes mencionados para "projects" (ou [] se não houver).
- Liste em "matchedKeywords" as palavras-chave incluídas e em "missingKeywords" até 6 termos relevantes da vaga/mercado ausentes no original.
- Gere "coverLetter" (2 parágrafos curtos e diretos ao recrutador), "linkedinHeadline" (máx. 200 caracteres) e "linkedinAbout" (1 parágrafo estratégico de 4 a 5 linhas).

${languageRules}

${jobDescription ? `DESCRIÇÃO DA VAGA ALVO:\n${jobDescription}\n` : ''}

CURRÍCULO ORIGINAL:
${resumeText}

Retorne APENAS um JSON válido seguindo exatamente esta estrutura:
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

    const cleanedJson = rawText
      .replace(/^```json\s*/i, '')
      .replace(/```\s*$/i, '')
      .trim();

    const parsed = JSON.parse(cleanedJson);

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
    if (error instanceof Error && error.message.startsWith('API_AUTH_ERROR')) {
      const code = error.message.split(':')[1];
      return NextResponse.json(
        { error: `Erro de autenticação/permissão na GEMINI_API_KEY (HTTP ${code}). Verifique a variável na Vercel.` },
        { status: 403 }
      );
    }

    if (error instanceof Error && error.message.startsWith('ALL_MODELS_FAILED')) {
      const details = error.message.split('|')[1] || '';
      return NextResponse.json(
        { error: `Falha ao obter resposta da IA (${details}). Tente novamente.` },
        { status: 503 }
      );
    }

    console.error('[ATS] Erro interno:', error);
    return NextResponse.json(
      { error: error instanceof Error ? `Erro interno: ${error.message}` : 'Erro interno ao processar a solicitação.' },
      { status: 500 }
    );
  }
}