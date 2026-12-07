import { getSectionLabels } from './resume-labels';
import type { Language, StructuredResume } from './resume-types';

/**
 * Converte o currículo estruturado em texto simples, em coluna única,
 * no formato mais seguro para colar em formulários de ATS (Gupy, Workday...).
 * Também é a entrada usada para recalcular o score após a otimização.
 */
export function resumeToPlainText(r: StructuredResume, language: Language = 'pt-BR'): string {
  const labels = getSectionLabels(language);
  const blocks: string[] = [];

  blocks.push([r.fullName, r.title, r.contact].filter(Boolean).join('\n'));

  if (r.summary) {
    blocks.push(`${labels.summary.toUpperCase()}\n${r.summary}`);
  }

  if (r.experience?.length) {
    const items = r.experience.map((exp) => {
      const header = `${exp.role} | ${exp.company} (${exp.period})`;
      const bullets = (exp.bullets || []).map((b) => `• ${b}`);
      return [header, ...bullets].join('\n');
    });
    blocks.push(`${labels.experience.toUpperCase()}\n${items.join('\n\n')}`);
  }

  if (r.projects?.length) {
    const items = r.projects.map(
      (p) => `${p.name} — ${p.stack}${p.url ? ` (${p.url})` : ''}\n${p.description}`
    );
    blocks.push(`${labels.projects.toUpperCase()}\n${items.join('\n\n')}`);
  }

  if (r.education?.length) {
    const items = r.education.map((edu) => `${edu.degree} — ${edu.institution} (${edu.year})`);
    blocks.push(`${labels.education.toUpperCase()}\n${items.join('\n')}`);
  }

  if (r.skills?.length) {
    blocks.push(`${labels.skills.toUpperCase()}\n${r.skills.join(' • ')}`);
  }

  if (r.certifications?.length) {
    const items = r.certifications.map((c) => `• ${c}`);
    blocks.push(`${labels.certifications.toUpperCase()}\n${items.join('\n')}`);
  }

  return blocks.filter(Boolean).join('\n\n');
}
