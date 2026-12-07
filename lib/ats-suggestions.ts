import type { AtsChecks } from './ats-scorer';

export type SuggestionId =
  | 'missingEmail'
  | 'missingPhone'
  | 'missingLinks'
  | 'missingSummary'
  | 'missingExperience'
  | 'missingEducation'
  | 'missingSkills'
  | 'fewActionVerbs'
  | 'fewMetrics'
  | 'shortResume'
  | 'missingJobTerms'
  | 'noJobDescription';

export interface Suggestion {
  id: SuggestionId;
  /** Pontos que o pilar ganha ao resolver a dica (aproximado). */
  impact: number;
  params?: Record<string, string | number>;
}

/**
 * Transforma os sinais do scorer em dicas acionáveis, da que mais pesa para a que menos pesa.
 * Só devolve identificadores e parâmetros: o texto vem do dicionário de idioma da interface.
 */
export function getSuggestions(checks: AtsChecks, hasJobDescription: boolean): Suggestion[] {
  const list: Suggestion[] = [];

  if (!checks.hasExperience) list.push({ id: 'missingExperience', impact: 7 });
  if (!checks.hasEmail) list.push({ id: 'missingEmail', impact: 7 });
  if (!checks.hasLinks) list.push({ id: 'missingLinks', impact: 7 });
  if (!checks.hasPhone) list.push({ id: 'missingPhone', impact: 6 });
  if (!checks.hasSummary) list.push({ id: 'missingSummary', impact: 6 });
  if (!checks.hasEducation) list.push({ id: 'missingEducation', impact: 6 });
  if (!checks.hasSkills) list.push({ id: 'missingSkills', impact: 6 });

  if (checks.actionVerbCount < 6) {
    list.push({
      id: 'fewActionVerbs',
      impact: Math.min(15, Math.round((10 - checks.actionVerbCount) * 1.5)),
      params: { count: checks.actionVerbCount },
    });
  }

  if (checks.metricsCount < 4) {
    list.push({ id: 'fewMetrics', impact: (4 - checks.metricsCount) * 2, params: { count: checks.metricsCount } });
  }

  if (checks.wordCount < 120) {
    list.push({ id: 'shortResume', impact: 5, params: { count: checks.wordCount } });
  }

  if (!hasJobDescription) {
    list.push({ id: 'noJobDescription', impact: 0 });
  } else if (checks.jobTerms.length >= 3) {
    const coverage = checks.matchedTerms.length / checks.jobTerms.length;
    if (coverage < 0.55 && checks.missingTerms.length > 0) {
      list.push({
        id: 'missingJobTerms',
        impact: Math.round((0.55 - coverage) * 45),
        params: { terms: checks.missingTerms.slice(0, 6).join(', ') },
      });
    }
  }

  return list.sort((a, b) => b.impact - a.impact);
}
