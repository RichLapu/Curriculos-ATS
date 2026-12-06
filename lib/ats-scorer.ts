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

export function evaluateAtsScore(
  rawText: string,
  jobDescription = ''
): AtsScoreBreakdown {
  const normalized = normalizeText(rawText);

  if (!normalized || normalized.length < 30) {
    return { total: 0, contact: 0, sections: 0, impactAndVerbs: 0, keywords: 0 };
  }

  // 1. Contato & Links Profissionais (até 20 pts)
  let contact = 0;
  const hasEmail = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(normalized);
  const hasPhone = /(\+?\d{1,3}[\s-]?)?(\(?\d{2,3}\)?[\s-]?)?\d{4,5}[\s-]?\d{4}/.test(normalized);
  const hasLinks = /(linkedin\.com|github\.com|gitlab\.com|behance\.net|vercel\.app|portfolio|https?:\/\/)/i.test(
    normalized
  );

  if (hasEmail) contact += 7;
  if (hasPhone) contact += 6;
  if (hasLinks) contact += 7;

  // 2. Seções Padrão Reconhecidas por ATS (até 25 pts)
  let sections = 0;
  const hasSummary = /\b(resumo|objetivo|sobre|summary|profile|about)/i.test(normalized);
  const hasExperience = /\b(experi[êe]ncia|hist[óo]rico profissional|experience|work history|employment)/i.test(
    normalized
  );
  const hasEducation = /\b(forma[çc][ãa]o|educa[çc][ãa]o|acad[êe]mic|education|academic)/i.test(normalized);
  const hasSkills = /\b(compet[êe]ncias|habilidades|tecnologias|ferramentas|skills|technologies|tools)/i.test(
    normalized
  );

  if (hasSummary) sections += 6;
  if (hasExperience) sections += 7;
  if (hasEducation) sections += 6;
  if (hasSkills) sections += 6;

  // 3. Verbos de Ação, Clareza de Sentenças e Métricas/Escopo (até 30 pts)
  let impactAndVerbs = 0;

  const actionTermsRegex =
    /\b(desenvolv\w*|implement\w*|cria\w*|criei|lider\w*|otimiz\w*|gerenci\w*|gest[ãa]o|arquitet\w*|estrutur\w*|redu[çz]\w*|aument\w*|automa\w*|manuten\w*|mantiv\w*|atua\w*|atuei|condu[çz]\w*|projet\w*|integra\w*|moderniz\w*|sustenta\w*|administra\w*|migra\w*|suporte|develop\w*|implement\w*|built|build\w*|led|lead\w*|optimiz\w*|manag\w*|architect\w*|design\w*|reduc\w*|increas\w*|automat\w*|maintain\w*|deliver\w*|deploy\w*)\b/gi;

  const uniqueActions = new Set(
    (normalized.match(actionTermsRegex) || []).map((v) => v.toLowerCase().slice(0, 6))
  );
  impactAndVerbs += Math.min(15, Math.round(uniqueActions.size * 1.5));

  const sentences = normalized
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 35);

  if (sentences.length >= 6) impactAndVerbs += 7;
  else if (sentences.length >= 3) impactAndVerbs += 4;
  else if (sentences.length >= 1) impactAndVerbs += 2;

  const metricsMatches =
    normalized.match(
      /(\b\d+(?:[.,]\d+)?%|\+\d+|\b\d+(?:[.,]\d+)?\s*(anos|years|meses|months|projetos|projects|usu[áa]rios|users|clientes|clients|sistemas|systems|servidores|servers|equipes|teams|folhas|horas|dias)|alta disponibilidade|high availability|ambiente cr[íi]tico|mission[- ]critical|produ[çc][ãa]o|production)/gi
    ) || [];

  impactAndVerbs += Math.min(8, metricsMatches.length * 2);

  // 4. Palavras-Chave e Densidade Técnica (até 25 pts)
  let keywords = 0;
  const jobTerms = extractJobTerms(jobDescription);

  if (jobTerms.length >= 3) {
    const { matched } = matchTerms(collapseSpacedLetters(rawText), jobTerms);
    const ratio = matched.length / jobTerms.length;
    // 55% de cobertura dos termos da vaga já garante a pontuação máxima do pilar
    keywords = Math.min(SCORE_MAX.keywords, Math.round((ratio / 0.55) * SCORE_MAX.keywords));
  } else {
    const words = normalized.split(/\s+/);
    const uniqueWords = new Set(words.map((w) => w.toLowerCase()));
    if (words.length >= 120 && uniqueWords.size >= 75) keywords = 25;
    else if (words.length >= 75) keywords = 16;
    else keywords = 8;
  }

  const total = Math.max(
    0,
    Math.min(100, Math.round(contact + sections + impactAndVerbs + keywords))
  );

  return {
    total,
    contact,
    sections,
    impactAndVerbs,
    keywords,
  };
}
