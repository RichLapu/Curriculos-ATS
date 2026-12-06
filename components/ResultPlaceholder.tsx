import { CheckCircle2, FileText, RefreshCw, Wand2 } from 'lucide-react';
import { useI18n } from '@/lib/i18n/context';
import { ProgressBar } from './ProgressBar';

export function EmptyResult({ onLoadExample }: { onLoadExample: () => void }) {
  const { m } = useI18n();
  return (
    <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 min-h-[560px] flex flex-col items-center justify-center p-8 text-center print:hidden">
      <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
        <FileText className="w-8 h-8" aria-hidden="true" />
      </div>
      <h2 className="text-lg font-bold text-slate-800">{m.empty.title}</h2>
      <p className="text-base text-slate-500 max-w-md mt-2 leading-relaxed">
        {m.empty.body} <strong className="text-slate-700">{m.input.optimize}</strong> {m.empty.bodyEnd}
      </p>
      <div className="mt-6 flex flex-col items-center gap-2">
        <span className="text-sm text-slate-500">{m.empty.orExample}</span>
        <button
          type="button"
          onClick={onLoadExample}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-sm font-semibold cursor-pointer"
        >
          <Wand2 className="w-4 h-4" aria-hidden="true" />
          {m.input.tryExample}
        </button>
      </div>
    </div>
  );
}

interface GeneratingHeaderProps {
  progress: number;
  stepIndex: number;
}

/** Cabeçalho de progresso exibido acima da folha enquanto a IA escreve. */
export function GeneratingHeader({ progress, stepIndex }: GeneratingHeaderProps) {
  const { m } = useI18n();
  const steps = m.progress.steps;

  return (
    <div
      aria-busy="true"
      className="bg-white rounded-2xl border border-indigo-200 shadow-sm p-6 space-y-4 print:hidden"
    >
      <div className="flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shadow-indigo-200 shrink-0">
          <RefreshCw className="w-5 h-5 animate-spin" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">{m.progress.generating}</h2>
            <span className="text-sm font-semibold text-indigo-600 tabular-nums">{Math.round(progress)}%</span>
          </div>
          <p className="text-sm text-slate-500">{m.progress.generatingHint}</p>
        </div>
      </div>

      <ProgressBar value={progress} label={m.progress.progressLabel} className="h-2" trackClassName="bg-slate-100" />

      <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {steps.map((stepLabel, idx) => {
          const isDone = idx < stepIndex;
          const isCurrent = idx === stepIndex;
          return (
            <li
              key={stepLabel}
              aria-current={isCurrent ? 'step' : undefined}
              className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs font-medium transition-colors ${
                isDone
                  ? 'bg-emerald-50/70 border-emerald-200/80 text-emerald-900'
                  : isCurrent
                    ? 'bg-indigo-50/80 border-indigo-200 text-indigo-950'
                    : 'bg-slate-50/70 border-slate-200/60 text-slate-400'
              }`}
            >
              {isDone ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
              ) : isCurrent ? (
                <RefreshCw className="w-4 h-4 text-indigo-600 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <span className="w-4 h-4 rounded-full border border-slate-300 shrink-0" aria-hidden="true" />
              )}
              <span className="leading-snug">{stepLabel}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Esqueleto da folha A4 enquanto o primeiro trecho do currículo não chega. */
export function SheetSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="bg-slate-200/60 p-3 sm:p-6 rounded-2xl border border-slate-200/80 print:hidden"
    >
      <div className="max-w-[794px] mx-auto bg-white border border-slate-200 p-8 sm:p-11 space-y-4 animate-pulse">
        <div className="space-y-2 border-b border-slate-200 pb-4">
          <div className="h-5 w-52 bg-slate-200 rounded" />
          <div className="h-3.5 w-36 bg-slate-200 rounded" />
          <div className="h-3 w-72 bg-slate-200/80 rounded" />
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-2 pt-2">
            <div className="h-3 w-40 bg-slate-300/80 rounded" />
            <div className="h-3 w-full bg-slate-200/80 rounded" />
            <div className="h-3 w-4/5 bg-slate-200/80 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
