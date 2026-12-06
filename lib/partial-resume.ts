import type { StructuredResume } from './resume-types';

const str = (v: unknown) => (typeof v === 'string' ? v : '');
const strList = (v: unknown) => (Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string') : []);
const objList = (v: unknown) =>
  Array.isArray(v) ? v.filter((o): o is Record<string, unknown> => !!o && typeof o === 'object') : [];

/**
 * Converte o JSON parcial do stream em um currículo exibível: campos ausentes
 * viram vazios e tipos inesperados são ignorados.
 */
export function toPartialResume(value: unknown): StructuredResume | null {
  if (!value || typeof value !== 'object') return null;
  const r = (value as Record<string, unknown>).optimizedResume;
  if (!r || typeof r !== 'object') return null;
  const o = r as Record<string, unknown>;

  return {
    fullName: str(o.fullName),
    title: str(o.title),
    contact: str(o.contact),
    summary: str(o.summary),
    skills: strList(o.skills),
    experience: objList(o.experience).map((e) => ({
      role: str(e.role),
      company: str(e.company),
      period: str(e.period),
      bullets: strList(e.bullets),
    })),
    projects: objList(o.projects).map((p) => ({
      name: str(p.name),
      stack: str(p.stack),
      url: str(p.url),
      description: str(p.description),
    })),
    education: objList(o.education).map((e) => ({
      degree: str(e.degree),
      institution: str(e.institution),
      year: str(e.year),
    })),
    certifications: strList(o.certifications),
  };
}

/** Em que parte da resposta o stream está (para o indicador de etapas). */
export function streamPhase(value: unknown): 'resume' | 'keywords' | 'done' {
  if (!value || typeof value !== 'object') return 'resume';
  const o = value as Record<string, unknown>;
  if ('improvements' in o || 'rewrites' in o) return 'done';
  if ('matchedKeywords' in o || 'missingKeywords' in o) return 'keywords';
  return 'resume';
}
