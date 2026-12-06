import { z } from 'zod';
import { LIMITS } from './limits';

export { LIMITS };

const language = z.enum(['pt-BR', 'en-US']).catch('pt-BR').default('pt-BR');

const jobDescription = z
  .string()
  .trim()
  .max(
    LIMITS.jobDescriptionMax,
    `A descrição da vaga excede o limite de ${LIMITS.jobDescriptionMax.toLocaleString('pt-BR')} caracteres.`
  )
  .optional()
  .default('');

export const optimizeRequestSchema = z.object({
  resumeText: z
    .string({ error: 'Envie o texto do currículo.' })
    .trim()
    .min(LIMITS.resumeMin, 'O texto do currículo é muito curto para análise.')
    .max(
      LIMITS.resumeMax,
      `O currículo excede o limite de ${LIMITS.resumeMax.toLocaleString('pt-BR')} caracteres.`
    ),
  jobDescription,
  language,
});

export type OptimizeRequest = z.infer<typeof optimizeRequestSchema>;

// Campos tolerantes: a IA às vezes omite chaves ou devolve null. Em vez de
// quebrar a interface, normalizamos para valores vazios seguros.
const text = z.string().nullish().transform((v) => v ?? '');
const textList = z
  .array(z.string())
  .nullish()
  .transform((v) => (v ?? []).map((s) => s.trim()).filter(Boolean));
const list = <T extends z.ZodType>(item: T) =>
  z
    .array(item)
    .nullish()
    .transform((v) => v ?? []);

export const structuredResumeSchema = z.object({
  fullName: text,
  title: text,
  contact: text,
  summary: text,
  skills: textList,
  experience: list(z.object({ role: text, company: text, period: text, bullets: textList })),
  projects: list(z.object({ name: text, stack: text, url: text, description: text })),
  education: list(z.object({ degree: text, institution: text, year: text })),
  certifications: textList,
});

export const optimizeAiSchema = z.object({
  optimizedResume: structuredResumeSchema,
  matchedKeywords: textList,
  missingKeywords: textList,
  improvements: textList,
  rewrites: list(z.object({ before: text, after: text })).transform((items) =>
    items.filter((r) => r.before && r.after)
  ),
});

export type OptimizeAiResponse = z.infer<typeof optimizeAiSchema>;

export const kitAiSchema = z.object({
  coverLetter: text,
  linkedinHeadline: text,
  linkedinAbout: text,
});

export const kitRequestSchema = z.object({
  resume: structuredResumeSchema.refine(
    (r) => JSON.stringify(r).length <= LIMITS.resumeMax * 1.5,
    'O currículo enviado é grande demais.'
  ),
  jobDescription,
  language,
});

/** Remove cercas de markdown que alguns modelos adicionam mesmo em modo JSON. */
export function stripJsonFences(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
}

export function parseOptimizeJson(raw: string): OptimizeAiResponse {
  return optimizeAiSchema.parse(JSON.parse(stripJsonFences(raw)));
}

export function parseKitJson(raw: string) {
  return kitAiSchema.parse(JSON.parse(stripJsonFences(raw)));
}
