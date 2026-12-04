export interface AtsScoreBreakdown {
  total: number;
  contact: number; // máx 20
  sections: number; // máx 25
  impactAndVerbs: number; // máx 30
  keywords: number; // máx 25
}

export interface ResumeExperience {
  role: string;
  company: string;
  period: string;
  bullets: string[];
}

export interface ResumeProject {
  name: string;
  stack: string;
  url?: string;
  description: string;
}

export interface ResumeEducation {
  degree: string;
  institution: string;
  year: string;
}

export interface StructuredResume {
  fullName: string;
  title: string;
  contact: string;
  summary: string;
  skills: string[];
  experience: ResumeExperience[];
  projects?: ResumeProject[];
  education: ResumeEducation[];
  certifications?: string[];
}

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
  const lowerTextNoAccents = stripAccents(normalized.toLowerCase());

  const stopwords = new Set([
    'para', 'como', 'com', 'dos', 'das', 'que', 'uma', 'uns', 'umas', 'por', 'mais', 'sobre',
    'vaga', 'trabalho', 'atuar', 'conhecimento', 'experiencia', 'desejavel', 'requisitos',
    'with', 'that', 'this', 'from', 'your', 'will', 'have', 'work', 'experience', 'skills',
  ]);

  const jobTerms =
    jobDescription && jobDescription.trim().length > 0
      ? Array.from(
          new Set(
            stripAccents(jobDescription.toLowerCase())
              .replace(/[^\w+#.-]/g, ' ')
              .split(/\s+/)
              .filter((w) => w.length >= 2 && !stopwords.has(w))
          )
        )
      : [];

  if (jobTerms.length >= 3) {
    const matchedCount = jobTerms.filter((term) => lowerTextNoAccents.includes(term)).length;
    const ratio = matchedCount / jobTerms.length;
    keywords = Math.min(25, Math.round((ratio / 0.55) * 25));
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

export function resumeToPlainText(
  r: StructuredResume,
  language: 'pt-BR' | 'en-US' = 'pt-BR'
): string {
  const headers =
    language === 'en-US'
      ? {
          summary: 'PROFESSIONAL SUMMARY',
          experience: 'WORK EXPERIENCE',
          projects: 'KEY PROJECTS',
          education: 'EDUCATION',
          skills: 'TECHNICAL SKILLS',
          certifications: 'CERTIFICATIONS',
        }
      : {
          summary: 'RESUMO PROFISSIONAL',
          experience: 'EXPERIÊNCIA PROFISSIONAL',
          projects: 'PROJETOS RELEVANTES',
          education: 'FORMAÇÃO ACADÊMICA',
          skills: 'COMPETÊNCIAS TÉCNICAS',
          certifications: 'CERTIFICAÇÕES',
        };

  const parts: string[] = [
    r.fullName,
    r.title,
    r.contact,
    headers.summary,
    r.summary,
    headers.experience,
    ...(r.experience || []).flatMap((exp) => [
      `${exp.role} | ${exp.company} (${exp.period})`,
      ...(exp.bullets || []),
    ]),
  ];

  if (r.projects && r.projects.length > 0) {
    parts.push(
      headers.projects,
      ...r.projects.map(
        (proj) =>
          `${proj.name} (${proj.stack})${proj.url ? ` - ${proj.url}` : ''}: ${proj.description}`
      )
    );
  }

  parts.push(
    headers.education,
    ...(r.education || []).map((edu) => `${edu.degree} — ${edu.institution} (${edu.year})`),
    headers.skills,
    (r.skills || []).join(', ')
  );

  if (r.certifications && r.certifications.length > 0) {
    parts.push(headers.certifications, ...r.certifications);
  }

  return parts.filter(Boolean).join('\n');
}