import { ArrowDown, ArrowRight } from 'lucide-react';
import { useI18n } from '@/lib/i18n/context';
import type { BulletRewrite } from '@/lib/resume-types';

const METRIC = /(\d+(?:[.,]\d+)?\s?%|R?\$\s?\d[\d.,]*\s?(?:mil|k|mi|M)?|\+?\d+(?:[.,]\d+)?\s?(?:x|mil|k)?\b)/gi;

/** Destaca o verbo de ação inicial e os números/percentuais da versão reescrita. */
function Emphasized({ text }: { text: string }) {
  const [, verb = '', rest = text] = text.match(/^(\S+)([\s\S]*)$/) ?? [];
  const parts = rest.split(METRIC);
  return (
    <>
      <strong className="font-bold text-indigo-700">{verb}</strong>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} className="font-semibold text-emerald-700 bg-emerald-100/70 rounded px-0.5">
            {part}
          </span>
        ) : (
          part
        )
      )}
    </>
  );
}

export function ChangesView({ rewrites }: { rewrites: BulletRewrite[] }) {
  const { m } = useI18n();

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5 print:hidden">
      <div className="space-y-1">
        <h2 className="text-base font-bold text-slate-900">{m.changes.heading}</h2>
        <p className="text-sm text-slate-500">{m.changes.intro}</p>
        <p className="flex flex-wrap gap-3 pt-1 text-xs text-slate-500" aria-hidden="true">
          <span>
            <strong className="text-indigo-700">Aa</strong> {m.changes.legendVerb}
          </span>
          <span>
            <span className="font-semibold text-emerald-700 bg-emerald-100/70 rounded px-0.5">42%</span>{' '}
            {m.changes.legendMetric}
          </span>
        </p>
      </div>

      {rewrites.length === 0 ? (
        <p className="text-sm text-slate-500">{m.changes.empty}</p>
      ) : (
        <ol className="space-y-4">
          {rewrites.map((r, idx) => (
            <li
              key={idx}
              className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-stretch gap-2 md:gap-3"
            >
              <div className="rounded-xl border border-rose-200/80 bg-rose-50/60 p-3.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-rose-700 mb-1">
                  {m.changes.before}
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">{r.before}</p>
              </div>
              <div className="flex items-center justify-center text-slate-400" aria-hidden="true">
                <ArrowRight className="hidden md:block w-5 h-5" />
                <ArrowDown className="md:hidden w-5 h-5" />
              </div>
              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-3.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 mb-1">
                  {m.changes.after}
                </div>
                <p className="text-sm text-slate-800 leading-relaxed">
                  <Emphasized text={r.after} />
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
