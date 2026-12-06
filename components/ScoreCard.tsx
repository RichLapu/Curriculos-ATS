import { AlertTriangle, Award, Check, Target } from 'lucide-react';
import { SCORE_MAX } from '@/lib/ats-scorer';
import type { AnalysisResult, AtsScoreBreakdown } from '@/lib/resume-types';

function scoreTone(score: number) {
  if (score >= 80) return { text: 'text-emerald-600', bar: 'bg-emerald-500', label: 'Bem estruturado' };
  if (score >= 60) return { text: 'text-amber-600', bar: 'bg-amber-500', label: 'Risco moderado' };
  return { text: 'text-rose-600', bar: 'bg-rose-500', label: 'Alto risco' };
}

const PILLARS: { key: keyof typeof SCORE_MAX; label: string }[] = [
  { key: 'contact', label: 'Contato e links' },
  { key: 'sections', label: 'Seções padrão' },
  { key: 'impactAndVerbs', label: 'Verbos de ação e métricas' },
  { key: 'keywords', label: 'Palavras-chave' },
];

function ScoreBox({ title, score, highlight }: { title: string; score: number; highlight?: boolean }) {
  const tone = scoreTone(score);
  return (
    <div
      className={`p-4 rounded-xl border ${
        highlight ? 'bg-emerald-50/70 border-emerald-200/80' : 'bg-slate-50 border-slate-200/80'
      }`}
    >
      <div className="text-sm text-slate-700 font-medium">{title}</div>
      <div className="mt-1.5 flex items-baseline gap-2">
        <span className={`text-3xl font-extrabold ${tone.text}`}>{score}%</span>
        <span className="text-xs font-medium text-slate-500">{tone.label}</span>
      </div>
      <div className="w-full bg-slate-200 h-2 rounded-full mt-3 overflow-hidden" aria-hidden="true">
        <div
          className={`h-full rounded-full transition-all duration-500 ${tone.bar}`}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}

function Breakdown({ before, after }: { before: AtsScoreBreakdown; after: AtsScoreBreakdown }) {
  return (
    <table className="w-full text-sm">
      <caption className="text-left text-sm font-semibold text-slate-700 mb-2">
        Detalhamento por pilar
      </caption>
      <thead className="sr-only">
        <tr>
          <th>Pilar</th>
          <th>Antes</th>
          <th>Depois</th>
        </tr>
      </thead>
      <tbody>
        {PILLARS.map(({ key, label }) => {
          const max = SCORE_MAX[key];
          const diff = after[key] - before[key];
          return (
            <tr key={key} className="border-t border-slate-100">
              <th scope="row" className="py-1.5 text-left font-normal text-slate-600">
                {label}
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

export function ScoreCard({ result }: { result: AnalysisResult }) {
  return (
    <section
      aria-labelledby="score-heading"
      className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-5"
    >
      <div className="flex items-center justify-between">
        <h2 id="score-heading" className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Target className="w-5 h-5 text-emerald-600" aria-hidden="true" />
          Score de Compatibilidade ATS
        </h2>
        <span
          className="text-xs font-semibold uppercase tracking-wider text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md"
          title="Calculado por regras determinísticas, sem IA"
        >
          Determinístico
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <ScoreBox title="Currículo Original" score={result.atsScoreBefore} />
        <ScoreBox title="Versão Otimizada" score={result.atsScoreAfter} highlight />
      </div>

      {result.breakdownBefore && result.breakdownAfter && (
        <Breakdown before={result.breakdownBefore} after={result.breakdownAfter} />
      )}

      <p className="text-xs text-slate-500 leading-relaxed">
        A pontuação é uma heurística própria (contato, seções, verbos/métricas e aderência à vaga),
        não a nota oficial de nenhum ATS. Use-a para comparar versões do seu currículo.
      </p>

      {result.matchedKeywords.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-slate-700 mb-2.5">
            Palavras-chave incluídas ({result.matchedKeywords.length}):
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
            Lacunas sugeridas para avaliar ({result.missingKeywords.length}):
          </h3>
          <p className="text-xs text-slate-500 mb-2.5">
            Termos relevantes da vaga/mercado ausentes no texto original (adicione só se tiver domínio):
          </p>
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
            Ajustes Estruturais Realizados:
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
    </section>
  );
}
