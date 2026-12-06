import { CheckCircle2, FileText, RefreshCw } from 'lucide-react';
import type { Language } from '@/lib/resume-types';
import { ProgressBar } from './ProgressBar';

export function EmptyResult() {
  return (
    <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 min-h-[560px] flex flex-col items-center justify-center p-8 text-center print:hidden">
      <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
        <FileText className="w-8 h-8" aria-hidden="true" />
      </div>
      <h2 className="text-lg font-bold text-slate-800">Seu currículo otimizado aparecerá aqui</h2>
      <p className="text-base text-slate-500 max-w-md mt-2 leading-relaxed">
        Cole seu currículo ou importe um PDF ao lado e clique em{' '}
        <strong className="text-slate-700">Otimizar Currículo com IA</strong> para gerar sua folha
        A4 (PDF/DOCX), carta de apresentação e perfil LinkedIn.
      </p>
    </div>
  );
}

interface GeneratingResultProps {
  language: Language;
  progress: number;
  steps: string[];
  stepIndex: number;
}

export function GeneratingResult({ language, progress, steps, stepIndex }: GeneratingResultProps) {
  return (
    <div
      aria-busy="true"
      className="bg-white rounded-2xl border border-indigo-200 shadow-sm min-h-[560px] flex flex-col justify-between p-8 print:hidden"
    >
      <div className="space-y-5">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shadow-indigo-200 shrink-0">
            <RefreshCw className="w-6 h-6 animate-spin" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {language === 'en-US'
                ? 'Generating your ATS-optimized resume...'
                : 'Gerando seu currículo otimizado com IA...'}
            </h2>
            <p className="text-sm text-slate-500">
              Aguarde alguns segundos enquanto estruturamos cada seção
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>Progresso da geração</span>
            <span className="text-indigo-600 tabular-nums">{Math.round(progress)}%</span>
          </div>
          <ProgressBar
            value={progress}
            label="Progresso da geração"
            className="h-2.5"
            trackClassName="bg-slate-100"
          />
        </div>

        <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          {steps.map((stepLabel, idx) => {
            const isDone = idx < stepIndex;
            const isCurrent = idx === stepIndex;
            return (
              <li
                key={stepLabel}
                aria-current={isCurrent ? 'step' : undefined}
                className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs font-medium transition-colors ${
                  isDone
                    ? 'bg-emerald-50/70 border-emerald-200/80 text-emerald-900'
                    : isCurrent
                      ? 'bg-indigo-50/80 border-indigo-200 text-indigo-950'
                      : 'bg-slate-50/70 border-slate-200/60 text-slate-400'
                }`}
              >
                {isDone ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                ) : isCurrent ? (
                  <RefreshCw className="w-4 h-4 text-indigo-600 animate-spin shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <span className="w-4 h-4 rounded-full border border-slate-300 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <span className="leading-snug">{stepLabel}</span>
              </li>
            );
          })}
        </ol>
      </div>

      <div
        aria-hidden="true"
        className="mt-6 p-6 rounded-xl border border-slate-200/80 bg-slate-50/60 space-y-4 animate-pulse"
      >
        <div className="space-y-2 border-b border-slate-200 pb-4">
          <div className="h-5 w-52 bg-slate-200 rounded" />
          <div className="h-3.5 w-36 bg-slate-200 rounded" />
          <div className="h-3 w-72 bg-slate-200/80 rounded" />
        </div>
        <div className="space-y-2">
          <div className="h-3 w-32 bg-slate-300/80 rounded" />
          <div className="h-3 w-full bg-slate-200/80 rounded" />
          <div className="h-3 w-5/6 bg-slate-200/80 rounded" />
        </div>
        <div className="space-y-2 pt-2">
          <div className="h-3 w-40 bg-slate-300/80 rounded" />
          <div className="h-3 w-full bg-slate-200/80 rounded" />
          <div className="h-3 w-4/5 bg-slate-200/80 rounded" />
          <div className="h-3 w-11/12 bg-slate-200/80 rounded" />
        </div>
      </div>
    </div>
  );
}
