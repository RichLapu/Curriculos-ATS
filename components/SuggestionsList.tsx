import { CheckCircle2, Lightbulb } from 'lucide-react';
import type { Suggestion } from '@/lib/ats-suggestions';
import { useI18n } from '@/lib/i18n/context';

interface SuggestionsListProps {
  suggestions: Suggestion[];
  title: string;
  /** Quantas dicas mostrar (as de maior impacto primeiro). */
  limit?: number;
  collapsible?: boolean;
}

export function SuggestionsList({ suggestions, title, limit = 5, collapsible }: SuggestionsListProps) {
  const { m } = useI18n();
  const visible = suggestions.slice(0, limit);

  const content =
    visible.length === 0 ? (
      <p className="flex items-center gap-2 text-sm text-emerald-700">
        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
        {m.tips.allGood}
      </p>
    ) : (
      <ul className="space-y-2">
        {visible.map((s) => (
          <li key={s.id} className="flex items-start justify-between gap-3 text-sm text-slate-700 leading-snug">
            <span className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2 shrink-0" aria-hidden="true" />
              {m.tips.items[s.id](s.params ?? {})}
            </span>
            {s.impact > 0 && (
              <span className="shrink-0 text-xs font-semibold tabular-nums text-emerald-700 bg-emerald-50 border border-emerald-200/70 rounded-md px-1.5 py-0.5">
                {m.tips.impact(s.impact)}
              </span>
            )}
          </li>
        ))}
      </ul>
    );

  if (!collapsible) {
    return (
      <div>
        <h3 className="text-sm font-semibold text-slate-700 mb-2.5 flex items-center gap-1.5">
          <Lightbulb className="w-4 h-4 text-amber-500" aria-hidden="true" />
          {title}
        </h3>
        {content}
      </div>
    );
  }

  return (
    <details className="group rounded-xl border border-amber-200/70 bg-amber-50/40 px-4 py-3">
      <summary className="flex items-center gap-1.5 text-sm font-semibold text-amber-900 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        <Lightbulb className="w-4 h-4 text-amber-500" aria-hidden="true" />
        {title}
        <span className="ml-auto text-xs text-amber-700 transition-transform group-open:rotate-180" aria-hidden="true">
          ▾
        </span>
      </summary>
      <div className="mt-3">{content}</div>
    </details>
  );
}
