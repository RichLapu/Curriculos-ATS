import { NextRequest, NextResponse } from 'next/server';
import {
  evaluateAtsScore,
  resumeToPlainText,
  StructuredResume,
} from '@/lib/ats-scorer';

export const maxDuration = 60;

const rateLimitMap = new Map<string, { count: number; timestamp: number }>();
const LIMIT = 20;
const WINDOW_MS = 60 * 60 * 1000;

const MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-2.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-2.5-flash',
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
          signal: AbortSignal.timeout(30000),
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
        await sleep(800);
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.message.startsWith('API_AUTH_ERROR')) {
        throw err;
      }

      if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
        console.warn(`[ATS] Timeout (30s) em ${model}. Tentando fallback...`);
        attemptsLog.push(`${model}: Timeout 30s`);
        continue;
      }

      console.warn(`[ATS] Falha de conexão em ${model}:`, err);
      attemptsLog.push(`${model}: Erro de rede`);
      if (i < MODELS.length - 1) {
        await sleep(800);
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
        { error: 'Limite de requisições por hora atingido. Tente novamente mais tarde.' },
        { status: 429 }
      );
    }

    const {
      resumeText = '',
      optimizedResume,
      jobDescription = '',
      language = 'pt-BR',
      mode = 'resume',
    } = await req.json();

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Chave GEMINI_API_KEY não configurada na Vercel.' },
        { status: 500 }
      );
    }

    const validLanguage: 'pt-BR' | 'en-US' = language === 'en-US' ? 'en-US' : 'pt-BR';

    // MODO SOB DEMANDA: Gera apenas Carta de Apresentação e textos do LinkedIn
    if (mode === 'kit') {
      const baseResumeText = optimizedResume
        ? resumeToPlainText(optimizedResume as StructuredResume, validLanguage)
        : resumeText;

      if (!baseResumeText || baseResumeText.trim().length < 50) {
        return NextResponse.json(
          { error: 'Currículo insuficiente para gerar carta e perfil LinkedIn.' },
          { status: 400 }
        );
      }

      const kitLanguageInstruction =
        validLanguage === 'en-US'
          ? 'IDIOMA OBRIGATÓRIO: INGLÊS AMERICANO (EN-US). Escreva todos os campos em inglês profissional.'
          : 'IDIOMA OBRIGATÓRIO: PORTUGUÊS BRASILEIRO (PT-BR). Escreva todos os campos em português profissional.';

      const kitPrompt = `
Você é um especialista sênior em Recrutamento Técnico e Personal Branding.
Com base no currículo otimizado e na vaga alvo abaixo, gere materiais de candidatura prontos para uso:
- "linkedinHeadline": Título estratégico para LinkedIn com palavras-chave da área (máx. 210 caracteres).
- "linkedinAbout": Texto para a seção "Sobre" do LinkedIn em 1º pessoa, direto e persuasivo (2 parágrafos curtos).
- "coverLetter": Carta de apresentação / mensagem de abordagem ao recrutador objetiva e personalizada (2 a 3 parágrafos curtos).

${kitLanguageInstruction}

${jobDescription ? `DESCRIÇÃO DA VAGA ALVO:\n${jobDescription}\n` : ''}

CURRÍCULO DO CANDIDATO:
${baseResumeText}

Retorne APENAS um JSON válido seguindo exatamente esta estrutura:
{
  "linkedinHeadline": string,
  "linkedinAbout": string,
  "coverLetter": string
}
`;

      const kitData = await callGeminiWithRetry(apiKey, kitPrompt);
      const rawKitText = kitData.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!rawKitText) {
        throw new Error('Resposta vazia retornada pelo modelo de IA.');
      }

      const cleanedKitJson = rawKitText
        .replace(/^```json\s*/i, '')
        .replace(/```\s*$/i, '')
        .trim();

      const parsedKit = JSON.parse(cleanedKitJson);

      if (record && now - record.timestamp < WINDOW_MS) {
        record.count += 1;
      } else {
        rateLimitMap.set(ip, { count: 1, timestamp: now });
      }

      return NextResponse.json({
        linkedinHeadline: parsedKit.linkedinHeadline || '',
        linkedinAbout: parsedKit.linkedinAbout || '',
        coverLetter: parsedKit.coverLetter || '',
      });
    }

    // MODO PRINCIPAL: Otimiza exclusivamente o currículo (payload leve e rápido)
    if (!resumeText || resumeText.trim().length < 50) {
      return NextResponse.json(
        { error: 'O texto do currículo é muito curto para análise.' },
        { status: 400 }
      );
    }

    const breakdownBefore = evaluateAtsScore(resumeText, jobDescription);

    const languageRules =
      validLanguage === 'en-US'
        ? `IDIOMA OBRIGATÓRIO: INGLÊS AMERICANO (EN-US).
TRADUZA INTEGRALMENTE TODOS OS TEXTOS DO CURRÍCULO PARA INGLÊS PROFISSIONAL (incluindo título, resumo, cargos, bullets, meses/datas como "May 2022 – Present", projetos, cursos e localização como "Brazil"). NÃO deixe nenhuma frase em português dentro de "optimizedResume".
O array "improvements" deve ficar em português.`
        : `IDIOMA OBRIGATÓRIO: PORTUGUÊS BRASILEIRO (PT-BR).
Escreva todo o currículo em português profissional e direto.`;

    const prompt = `
Você é um especialista sênior em Recrutamento Técnico e sistemas ATS (Gupy, Workday, Greenhouse, Lever).
Reescreva o currículo abaixo otimizado para máxima pontuação em filtros ATS, mantendo total veracidade dos fatos:
- Cabeçalho completo com nome, título profissional claro e contatos/links.
- Use verbos de ação fortes no início de cada bullet point das experiências e termine cada bullet com ponto final.
- Preserve todos os números, métricas e indicadores técnicos reais do currículo original.
- Extraia os projetos relevantes mencionados para "projects" (ou [] se não houver).
- Liste em "matchedKeywords" as palavras-chave incluídas e em "missingKeywords" até 6 termos relevantes da vaga/mercado ausentes no original.

${languageRules}

${jobDescription ? `DESCRIÇÃO DA VAGA ALVO:\n${jobDescription}\n` : ''}

CURRÍCULO ORIGINAL:
${resumeText}

Retorne APENAS um JSON válido seguindo exatamente esta estrutura:
{
  "matchedKeywords": string[],
  "missingKeywords": string[],
  "improvements": string[],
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
      coverLetter: '',
      linkedinHeadline: '',
      linkedinAbout: '',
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