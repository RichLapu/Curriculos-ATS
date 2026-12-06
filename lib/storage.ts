import type { AnalysisResult, CandidateKit, Language } from './resume-types';

export const DRAFT_STORAGE_KEY = 'curriculos_ats_draft_v3';
export const PROFILES_STORAGE_KEY = 'curriculos_ats_profiles_v1';
export const MAX_PROFILES = 3;

export interface Draft {
  resumeText: string;
  jobDescription: string;
  language: Language;
  result: AnalysisResult | null;
}

export interface SavedProfile extends Draft {
  id: string;
  name: string;
  updatedAt: string;
}

export const EMPTY_DRAFT: Draft = {
  resumeText: '',
  jobDescription: '',
  language: 'pt-BR',
  result: null,
};

function readJson<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Quota excedida ou modo privado: o app segue funcionando sem persistência.
  }
}

/**
 * Versões antigas guardavam carta e LinkedIn no nível raiz do resultado.
 * Converte para o formato atual (campo "kit") ao carregar.
 */
export function migrateResult(result: unknown): AnalysisResult | null {
  if (!result || typeof result !== 'object') return null;
  const r = result as AnalysisResult & Partial<CandidateKit>;
  if (!r.optimizedResume) return null;
  if (r.kit === undefined && (r.coverLetter || r.linkedinHeadline || r.linkedinAbout)) {
    const { coverLetter = '', linkedinHeadline = '', linkedinAbout = '', ...rest } = r;
    return { ...rest, kit: { coverLetter, linkedinHeadline, linkedinAbout } };
  }
  return r;
}

export function loadDraft(): Draft {
  const saved = readJson<Partial<Draft>>(DRAFT_STORAGE_KEY);
  if (!saved) return EMPTY_DRAFT;
  return {
    resumeText: typeof saved.resumeText === 'string' ? saved.resumeText : '',
    jobDescription: typeof saved.jobDescription === 'string' ? saved.jobDescription : '',
    language: saved.language === 'en-US' ? 'en-US' : 'pt-BR',
    result: migrateResult(saved.result),
  };
}

export function saveDraft(draft: Draft): void {
  writeJson(DRAFT_STORAGE_KEY, draft);
}

export function clearDraft(): void {
  try {
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // ignora
  }
}

export function loadProfiles(): SavedProfile[] {
  const saved = readJson<unknown>(PROFILES_STORAGE_KEY);
  if (!Array.isArray(saved)) return [];
  return (saved as SavedProfile[]).map((p) => ({ ...p, result: migrateResult(p.result) }));
}

export function saveProfiles(profiles: SavedProfile[]): void {
  writeJson(PROFILES_STORAGE_KEY, profiles);
}
