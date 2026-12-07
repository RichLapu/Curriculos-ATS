import { Highlighter } from 'lucide-react';
import { useI18n } from '@/lib/i18n/context';

interface KeywordCoverageProps {
  matched: string[];
  missing: string[];
  enabled: boolean;
  onToggle: (value: boolean) => void;
}

/** Cobertura dos termos da vaga no currículo otimizado + opção de destacá-los na folha. */
export function KeywordCoverage({ matched, missing, enabled, onToggle }: KeywordCoverageProps) {
  const { m } = useI18n();
  const total = matched.length + missing.length;
  if (total === 0) return null;
  const pct = Math.round((matched.length / total) * 100);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 space-y-3 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="relative w-11 h-11 shrink-0 rounded-full grid place-items-center text-xs font-bold text-slate-800"
            style={{
              background: `conic-gradient(var(--color-emerald-500) ${pct * 3.6}deg, var(--color-slate-200) 0deg)`,
            }}
            aria-hidden="true"
          >
            <span className="absolute inset-1 rounded-full bg-white grid place-items-center tabular-nums">
              {pct}%
            </span>
          </div>
          <p className="text-sm font-semibold text-slate-800" data-testid="keyword-coverage">
            {m.preview.coverage(matched.length, total)}
          </p>
        </div>

        <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer select-none">
          <Highlighter className="w-4 h-4 text-amber-500" aria-hidden="true" />
          {m.preview.highlight}
          <input
            type="checkbox"
            role="switch"
            checked={enabled}
            onChange={(e) => onToggle(e.target.checked)}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className="relative w-9 h-5 rounded-full bg-slate-300 transition-colors peer-checked:bg-indigo-600 peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-500 after:absolute after:top-0.5 after:left-0.5 after:w-4 after:h-4 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-4"
          />
        </label>
      </div>

      {missing.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-semibold text-slate-500">{m.preview.missingTerms}</span>
          {missing.slice(0, 12).map((term) => (
            <span
              key={term}
              className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200"
            >
              {term}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
