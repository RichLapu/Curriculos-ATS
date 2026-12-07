import { useMemo } from 'react';
import { AlertTriangle, Award, Check, Target } from 'lucide-react';
import { analyzeResume, SCORE_MAX } from '@/lib/ats-scorer';
import { getSuggestions } from '@/lib/ats-suggestions';
import { useI18n } from '@/lib/i18n/context';
import type { Messages } from '@/lib/i18n/messages';
import { resumeToPlainText } from '@/lib/resume-text';
import type { AnalysisResult, AtsScoreBreakdown, Language } from '@/lib/resume-types';
import { SuggestionsList } from './SuggestionsList';

function scoreTone(score: number, m: Messages) {
  if (score >= 80) return { text: 'text-emerald-600', bar: 'bg-emerald-500', label: m.score.good };
  if (score >= 60) return { text: 'text-amber-600', bar: 'bg-amber-500', label: m.score.moderate };
  return { text: 'text-rose-600', bar: 'bg-rose-500', label: m.score.high };
}

const PILLARS = ['contact', 'sections', 'impactAndVerbs', 'keywords'] as const;

function ScoreBox({ title, score, highlight }: { title: string; score: number; highlight?: boolean }) {
  const { m } = useI18n();
  const tone = scoreTone(score, m);
  return (
    <div
      className={`p-4 rounded-xl border ${
        highlight ? 'bg-emerald-50/70 border-emerald-200/80' : 'bg-slate-50 border-slate-200/80'
      }`}
    >
      <div className="text-sm text-slate-700 font-medium">{title}</div>
      <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
        <span className={`text-3xl font-extrabold ${tone.text}`}>{score}%</span>
        <span className="text-xs font-medium text-slate-500">{tone.label}</span>
      </div>
      <div className="w-full bg-slate-200 h-2 rounded-full mt-3 overflow-hidden" aria-hidden="true">
        <div className={`h-full rounded-full transition-all duration-500 ${tone.bar}`} style={{ width: `${score}%` }} />
      </div>
    </div>
  );
}

function Breakdown({ before, after }: { before: AtsScoreBreakdown; after: AtsScoreBreakdown }) {
  const { m } = useI18n();
  return (
    <table className="w-full text-sm">
      <caption className="text-left text-sm font-semibold text-slate-700 mb-2">{m.score.breakdown}</caption>
      <thead className="sr-only">
        <tr>
          <th>{m.score.pillar}</th>
          <th>{m.score.before}</th>
          <th>{m.score.after}</th>
        </tr>
      </thead>
      <tbody>
        {PILLARS.map((key) => {
          const max = SCORE_MAX[key];
          const diff = after[key] - before[key];
          return (
            <tr key={key} className="border-t border-slate-100">
              <th scope="row" className="py-1.5 text-left font-normal text-slate-600">
                {m.score.pillars[key]}
              </th>
              <td className="py-1.5 text-right tabular-nums text-slate-500">
                {before[key]}/{max}
              </td>
              <td className="py-1.5 text-right tabular-nums font-semibold text-slate-800 w-24">
                {after[key]}/{max}
                {diff !== 0 && (
                  <span className={`ml-1.5 text-xs ${diff > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {diff > 0 ? `+${diff}` : diff}
                  </span>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

interface ScoreCardProps {
  result: AnalysisResult;
  language: Language;
  jobDescription: string;
}

export function ScoreCard({ result, language, jobDescription }: ScoreCardProps) {
  const { m } = useI18n();

  // Dicas recalculadas sobre a versão otimizada (inclusive após edições manuais)
  const remaining = useMemo(() => {
    const { checks } = analyzeResume(resumeToPlainText(result.optimizedResume, language), jobDescription);
    return getSuggestions(checks, jobDescription.trim().length > 0).filter((s) => s.id !== 'noJobDescription');
  }, [result.optimizedResume, language, jobDescription]);

  return (
    <section
      aria-labelledby="score-heading"
      data-testid="score-card"
      className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-5"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="score-heading" className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Target className="w-5 h-5 text-emerald-600" aria-hidden="true" />
          {m.score.heading}
        </h2>
        <span
          className="text-xs font-semibold uppercase tracking-wider text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md"
          title={m.score.deterministicTitle}
        >
          {m.score.deterministic}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <ScoreBox title={m.score.original} score={result.atsScoreBefore} />
        <ScoreBox title={m.score.optimized} score={result.atsScoreAfter} highlight />
      </div>

      {result.breakdownBefore && result.breakdownAfter && (
        <Breakdown before={result.breakdownBefore} after={result.breakdownAfter} />
      )}

      <p className="text-xs text-slate-500 leading-relaxed">{m.score.disclaimer}</p>

      {result.matchedKeywords.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-slate-700 mb-2.5">
            {m.score.matched(result.matchedKeywords.length)}
          </h3>
          <ul className="flex flex-wrap gap-2">
            {result.matchedKeywords.map((kw, idx) => (
              <li
                key={`${kw}-${idx}`}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-sm font-medium bg-emerald-50 text-emerald-800 border border-emerald-200/80"
              >
                <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                {kw}
              </li>
            ))}
          </ul>
        </div>
      )}

      {result.missingKeywords.length > 0 && (
        <div className="pt-3 border-t border-slate-100">
          <h3 className="text-sm font-semibold text-amber-800 mb-2 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-600" aria-hidden="true" />
            {m.score.missing(result.missingKeywords.length)}
          </h3>
          <p className="text-xs text-slate-500 mb-2.5">{m.score.missingHint}</p>
          <ul className="flex flex-wrap gap-2">
            {result.missingKeywords.map((kw, idx) => (
              <li
                key={`${kw}-${idx}`}
                className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/80"
              >
                + {kw}
              </li>
            ))}
          </ul>
        </div>
      )}

      {result.improvements.length > 0 && (
        <div className="pt-4 border-t border-slate-100">
          <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
            <Award className="w-4 h-4 text-indigo-600" aria-hidden="true" />
            {m.score.improvements}
          </h3>
          <ul className="space-y-2.5">
            {result.improvements.map((tip, idx) => (
              <li key={idx} className="text-sm text-slate-700 flex items-start gap-2.5 leading-relaxed">
                <span className="w-2 h-2 rounded-full bg-indigo-500 mt-2 shrink-0" aria-hidden="true" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="pt-4 border-t border-slate-100">
        <SuggestionsList suggestions={remaining} title={m.tips.afterHeading} limit={4} />
      </div>
    </section>
  );
}
