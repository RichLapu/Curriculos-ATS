import type { Language } from './resume-types';

export interface SectionLabels {
  summary: string;
  experience: string;
  projects: string;
  education: string;
  skills: string;
  certifications: string;
}

/**
 * Títulos de seção usados na folha A4, no .docx e no texto simples.
 * Fonte única para evitar divergência entre os formatos exportados.
 */
export const SECTION_LABELS: Record<Language, SectionLabels> = {
  'pt-BR': {
    summary: 'Resumo Profissional',
    experience: 'Experiência Profissional',
    projects: 'Projetos Relevantes',
    education: 'Formação Acadêmica',
    skills: 'Competências Técnicas & Ferramentas',
    certifications: 'Certificações e Cursos',
  },
  'en-US': {
    summary: 'Professional Summary',
    experience: 'Work Experience',
    projects: 'Key Projects',
    education: 'Education',
    skills: 'Technical Skills & Tools',
    certifications: 'Certifications',
  },
};

export function getSectionLabels(language: Language): SectionLabels {
  return SECTION_LABELS[language] ?? SECTION_LABELS['pt-BR'];
}
