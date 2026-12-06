import type { AtsScoreBreakdown } from './resume-types';

export type {
  AtsScoreBreakdown,
  ResumeEducation,
  ResumeExperience,
  ResumeProject,
  StructuredResume,
} from './resume-types';
export { resumeToPlainText } from './resume-text';

export const SCORE_MAX = {
  contact: 20,
  sections: 25,
  impactAndVerbs: 30,
  keywords: 25,
} as const;

function stripAccents(str: string): string {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function collapseSpacedLetters(str: string): string {
  return str.replace(
    /(?<![\p{L}])(?:[\p{Lu}][ \t]){2,}[\p{Lu}](?![\p{L}])/gu,
    (match) => match.replace(/[ \t]/g, '')
  );
}

function normalizeText(raw: string): string {
  return collapseSpacedLetters(raw)
    .replace(/[•▪◦●■◆\-–—]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const STOPWORDS = new Set([
  // PT-BR
  'para', 'como', 'com', 'dos', 'das', 'que', 'uma', 'uns', 'umas', 'por', 'mais', 'sobre',
  'nas', 'nos', 'pelo', 'pela', 'pelos', 'pelas', 'seu', 'sua', 'seus', 'suas', 'ser', 'ter',
  'nossa', 'nosso', 'nossos', 'nossas', 'voce', 'voces', 'sao', 'esta', 'estar', 'entre',
  'ate', 'tambem', 'bem', 'muito', 'cada', 'onde', 'quando', 'qual', 'quais', 'outros',
  'outras', 'todo', 'toda', 'todos', 'todas', 'isso', 'este', 'essa', 'esse', 'aqui',
  'vaga', 'vagas', 'trabalho', 'trabalhar', 'atuar', 'atuacao', 'conhecimento',
  'conhecimentos', 'experiencia', 'experiencias', 'desejavel', 'desejaveis', 'requisitos',
  'requisito', 'diferencial', 'diferenciais', 'empresa', 'equipe', 'time', 'area',
  'atividades', 'responsabilidades', 'beneficios', 'oportunidade', 'buscamos', 'procuramos',
  'pessoa', 'profissional', 'candidato', 'candidata', 'forma', 'dia', 'dias', 'ano', 'anos',
  'nivel', 'boa', 'bom', 'boas', 'bons', 'grande', 'novo', 'nova', 'novos', 'novas',
  'principais', 'possuir', 'fazer', 'parte', 'local', 'modelo', 'regime', 'contratacao',
  // EN-US
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'you', 'will', 'have', 'has',
  'are', 'our', 'out', 'who', 'what', 'all', 'any', 'can', 'not', 'but', 'its', 'into',
  'about', 'their', 'they', 'them', 'more', 'other', 'such', 'well', 'also', 'must',
  'work', 'working', 'experience', 'skills', 'skill', 'requirements', 'required',
  'preferred', 'plus', 'nice', 'team', 'company', 'role', 'job', 'position', 'years',
  'year', 'strong', 'ability', 'knowledge', 'responsibilities', 'benefits', 'looking',
  'candidate', 'join', 'help', 'new', 'good', 'great', 'including', 'etc',
]);

/** Termos técnicos curtos que não devem ser descartados pelo filtro de tamanho mínimo. */
const SHORT_TECH_TERMS = new Set([
  'go', 'ai', 'ia', 'ml', 'ux', 'ui', 'qa', 'bi', 'js', 'ts', 'db', 'ci', 'cd',
  'aws', 'gcp', 'sql', 'api', 'css', 'php', 'ios', 'erp', 'crm', 'sap', 'seo', 'git',
]);

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Extrai termos únicos e relevantes de uma descrição de vaga:
 * remove acentos, pontuação de borda (ex: "Docker." → "docker") e palavras genéricas.
 */
export function extractJobTerms(jobDescription: string): string[] {
  if (!jobDescription || !jobDescription.trim()) return [];

  const tokens = stripAccents(jobDescription.toLowerCase())
    .replace(/[^\w+#.\-/]/g, ' ')
    .split(/[\s/]+/)
    .map((w) => w.replace(/^[.\-]+|[.\-]+$/g, ''))
    .filter(Boolean);

  return Array.from(
    new Set(
      tokens.filter((w) => {
        if (STOPWORDS.has(w)) return false;
        if (/^\d+$/.test(w)) return false;
        if (w.length >= 3) return true;
        return SHORT_TECH_TERMS.has(w) || /[+#]/.test(w);
      })
    )
  );
}

/**
 * Verifica quais termos aparecem no texto como palavra inteira.
 * Evita falsos positivos de busca por substring ("java" em "javascript",
 * "go" em "google", "react" em "reactive"), preservando termos como "c++",
 * "c#" e "node.js".
 */
export function matchTerms(
  text: string,
  terms: string[]
): { matched: string[]; missing: string[] } {
  const haystack = stripAccents(text.toLowerCase());
  const matched: string[] = [];
  const missing: string[] = [];

  for (const term of terms) {
    const pattern = new RegExp(
      `(?<![\\p{L}\\p{N}+#])${escapeRegExp(term).replace(/-/g, '[-\\s]?')}(?![\\p{L}\\p{N}+#])`,
      'u'
    );
    (pattern.test(haystack) ? matched : missing).push(term);
  }

  return { matched, missing };
}

export interface AtsChecks {
  hasEmail: boolean;
  hasPhone: boolean;
  hasLinks: boolean;
  hasSummary: boolean;
  hasExperience: boolean;
  hasEducation: boolean;
  hasSkills: boolean;
  actionVerbCount: number;
  sentenceCount: number;
  metricsCount: number;
  wordCount: number;
  jobTerms: string[];
  matchedTerms: string[];
  missingTerms: string[];
}

export interface AtsAnalysis {
  breakdown: AtsScoreBreakdown;
  checks: AtsChecks;
}

const EMPTY_CHECKS: AtsChecks = {
  hasEmail: false,
  hasPhone: false,
  hasLinks: false,
  hasSummary: false,
  hasExperience: false,
  hasEducation: false,
  hasSkills: false,
  actionVerbCount: 0,
  sentenceCount: 0,
  metricsCount: 0,
  wordCount: 0,
  jobTerms: [],
  matchedTerms: [],
  missingTerms: [],
};

const ACTION_TERMS =
  /\b(desenvolv\w*|implement\w*|cria\w*|criei|lider\w*|otimiz\w*|gerenci\w*|gest[ãa]o|arquitet\w*|estrutur\w*|redu[çz]\w*|aument\w*|automa\w*|manuten\w*|mantiv\w*|atua\w*|atuei|condu[çz]\w*|projet\w*|integra\w*|moderniz\w*|sustenta\w*|administra\w*|migra\w*|suporte|develop\w*|implement\w*|built|build\w*|led|lead\w*|optimiz\w*|manag\w*|architect\w*|design\w*|reduc\w*|increas\w*|automat\w*|maintain\w*|deliver\w*|deploy\w*)\b/gi;

const METRICS =
  /(\b\d+(?:[.,]\d+)?%|\+\d+|\b\d+(?:[.,]\d+)?\s*(anos|years|meses|months|projetos|projects|usu[áa]rios|users|clientes|clients|sistemas|systems|servidores|servers|equipes|teams|folhas|horas|dias)|alta disponibilidade|high availability|ambiente cr[íi]tico|mission[- ]critical|produ[çc][ãa]o|production)/gi;

/**
 * Análise completa: a pontuação por pilar e os sinais que a explicam.
 * Os sinais alimentam as dicas mostradas ao usuário.
 */
export function analyzeResume(rawText: string, jobDescription = ''): AtsAnalysis {
  const normalized = normalizeText(rawText);

  if (!normalized || normalized.length < 30) {
    return {
      breakdown: { total: 0, contact: 0, sections: 0, impactAndVerbs: 0, keywords: 0 },
      checks: EMPTY_CHECKS,
    };
  }

  // 1. Contato & Links Profissionais (até 20 pts)
  const hasEmail = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(normalized);
  const hasPhone = /(\+?\d{1,3}[\s-]?)?(\(?\d{2,3}\)?[\s-]?)?\d{4,5}[\s-]?\d{4}/.test(normalized);
  const hasLinks =
    /(linkedin\.com|github\.com|gitlab\.com|behance\.net|vercel\.app|portfolio|https?:\/\/)/i.test(normalized);
  const contact = (hasEmail ? 7 : 0) + (hasPhone ? 6 : 0) + (hasLinks ? 7 : 0);

  // 2. Seções Padrão Reconhecidas por ATS (até 25 pts)
  const hasSummary = /\b(resumo|objetivo|sobre|summary|profile|about)/i.test(normalized);
  const hasExperience =
    /\b(experi[êe]ncia|hist[óo]rico profissional|experience|work history|employment)/i.test(normalized);
  const hasEducation = /\b(forma[çc][ãa]o|educa[çc][ãa]o|acad[êe]mic|education|academic)/i.test(normalized);
  const hasSkills =
    /\b(compet[êe]ncias|habilidades|tecnologias|ferramentas|skills|technologies|tools)/i.test(normalized);
  const sections =
    (hasSummary ? 6 : 0) + (hasExperience ? 7 : 0) + (hasEducation ? 6 : 0) + (hasSkills ? 6 : 0);

  // 3. Verbos de Ação, Clareza de Sentenças e Métricas/Escopo (até 30 pts)
  const uniqueActions = new Set(
    (normalized.match(ACTION_TERMS) || []).map((v) => v.toLowerCase().slice(0, 6))
  );
  const sentences = normalized
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 35);
  const metricsMatches = normalized.match(METRICS) || [];

  let impactAndVerbs = Math.min(15, Math.round(uniqueActions.size * 1.5));
  if (sentences.length >= 6) impactAndVerbs += 7;
  else if (sentences.length >= 3) impactAndVerbs += 4;
  else if (sentences.length >= 1) impactAndVerbs += 2;
  impactAndVerbs += Math.min(8, metricsMatches.length * 2);

  // 4. Palavras-Chave e Densidade Técnica (até 25 pts)
  const jobTerms = extractJobTerms(jobDescription);
  const { matched, missing } = matchTerms(collapseSpacedLetters(rawText), jobTerms);
  const words = normalized.split(/\s+/);

  let keywords: number;
  if (jobTerms.length >= 3) {
    const ratio = matched.length / jobTerms.length;
    // 55% de cobertura dos termos da vaga já garante a pontuação máxima do pilar
    keywords = Math.min(SCORE_MAX.keywords, Math.round((ratio / 0.55) * SCORE_MAX.keywords));
  } else {
    const uniqueWords = new Set(words.map((w) => w.toLowerCase()));
    if (words.length >= 120 && uniqueWords.size >= 75) keywords = 25;
    else if (words.length >= 75) keywords = 16;
    else keywords = 8;
  }

  const total = Math.max(0, Math.min(100, Math.round(contact + sections + impactAndVerbs + keywords)));

  return {
    breakdown: { total, contact, sections, impactAndVerbs, keywords },
    checks: {
      hasEmail,
      hasPhone,
      hasLinks,
      hasSummary,
      hasExperience,
      hasEducation,
      hasSkills,
      actionVerbCount: uniqueActions.size,
      sentenceCount: sentences.length,
      metricsCount: metricsMatches.length,
      wordCount: words.length,
      jobTerms,
      matchedTerms: matched,
      missingTerms: missing,
    },
  };
}

export function evaluateAtsScore(rawText: string, jobDescription = ''): AtsScoreBreakdown {
  return analyzeResume(rawText, jobDescription).breakdown;
}

/** Monta uma única regex que encontra qualquer um dos termos como palavra inteira. */
function buildTermsRegex(terms: string[]): RegExp | null {
  const sources = [...new Set(terms)]
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map((t) => escapeRegExp(t).replace(/-/g, '[-\\s]?'));
  if (!sources.length) return null;
  return new RegExp(`(?<![\\p{L}\\p{N}+#])(?:${sources.join('|')})(?![\\p{L}\\p{N}+#])`, 'giu');
}

export interface TextSegment {
  text: string;
  match: boolean;
}

/**
 * Divide o texto em trechos marcando onde aparecem os termos (para destacar
 * palavras-chave na tela). Compara sem acentos e sem diferenciar maiúsculas,
 * mas devolve o texto original intacto.
 */
export function splitByTerms(text: string, terms: string[]): TextSegment[] {
  if (!text) return [];
  const regex = buildTermsRegex(terms);
  if (!regex) return [{ text, match: false }];

  // Remover acentos com NFD muda o tamanho da string. Para manter os índices
  // alinhados com o original, normaliza caractere a caractere.
  const folded = Array.from(text, (ch) => {
    const base = stripAccents(ch);
    return base.length === ch.length ? base : ch;
  }).join('');

  const segments: TextSegment[] = [];
  let last = 0;
  for (const m of folded.matchAll(regex)) {
    const start = m.index ?? 0;
    if (start > last) segments.push({ text: text.slice(last, start), match: false });
    segments.push({ text: text.slice(start, start + m[0].length), match: true });
    last = start + m[0].length;
  }
  if (last < text.length) segments.push({ text: text.slice(last), match: false });
  return segments;
}
