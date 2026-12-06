import { z } from 'zod';
import { LIMITS } from './limits';

export { LIMITS };

export const optimizeRequestSchema = z.object({
  resumeText: z
    .string({ error: 'Envie o texto do currículo.' })
    .trim()
    .min(LIMITS.resumeMin, 'O texto do currículo é muito curto para análise.')
    .max(
      LIMITS.resumeMax,
      `O currículo excede o limite de ${LIMITS.resumeMax.toLocaleString('pt-BR')} caracteres.`
    ),
  jobDescription: z
    .string()
    .trim()
    .max(
      LIMITS.jobDescriptionMax,
      `A descrição da vaga excede o limite de ${LIMITS.jobDescriptionMax.toLocaleString('pt-BR')} caracteres.`
    )
    .optional()
    .default(''),
  language: z.enum(['pt-BR', 'en-US']).catch('pt-BR').default('pt-BR'),
});

export type OptimizeRequest = z.infer<typeof optimizeRequestSchema>;

// Campos tolerantes: a IA às vezes omite chaves ou devolve null. Em vez de
// quebrar a interface, normalizamos para valores vazios seguros.
const text = z.string().nullish().transform((v) => v ?? '');
const textList = z
  .array(z.string())
  .nullish()
  .transform((v) => (v ?? []).map((s) => s.trim()).filter(Boolean));

export const structuredResumeSchema = z.object({
  fullName: text,
  title: text,
  contact: text,
  summary: text,
  skills: textList,
  experience: z
    .array(
      z.object({
        role: text,
        company: text,
        period: text,
        bullets: textList,
      })
    )
    .nullish()
    .transform((v) => v ?? []),
  projects: z
    .array(
      z.object({
        name: text,
        stack: text,
        url: text,
        description: text,
      })
    )
    .nullish()
    .transform((v) => v ?? []),
  education: z
    .array(
      z.object({
        degree: text,
        institution: text,
        year: text,
      })
    )
    .nullish()
    .transform((v) => v ?? []),
  certifications: textList,
});

export const aiResponseSchema = z.object({
  matchedKeywords: textList,
  missingKeywords: textList,
  improvements: textList,
  coverLetter: text,
  linkedinHeadline: text,
  linkedinAbout: text,
  optimizedResume: structuredResumeSchema,
});

export type AiResponse = z.infer<typeof aiResponseSchema>;

/** Remove cercas de markdown que alguns modelos adicionam mesmo em modo JSON. */
export function parseAiJson(raw: string): AiResponse {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  return aiResponseSchema.parse(JSON.parse(cleaned));
}
