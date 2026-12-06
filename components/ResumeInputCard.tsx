import { useMemo } from 'react';
import { Briefcase, RefreshCw, Sparkles, Upload, Wand2 } from 'lucide-react';
import { analyzeResume } from '@/lib/ats-scorer';
import { getSuggestions } from '@/lib/ats-suggestions';
import { useI18n } from '@/lib/i18n/context';
import { LIMITS } from '@/lib/limits';
import type { Language } from '@/lib/resume-types';
import { ProgressBar } from './ProgressBar';
import { SuggestionsList } from './SuggestionsList';

interface ResumeInputCardProps {
  resumeText: string;
  onResumeTextChange: (value: string) => void;
  jobDescription: string;
  onJobDescriptionChange: (value: string) => void;
  onClearText: () => void;
  onLoadExample: () => void;
  fileName: string;
  isParsingFile: boolean;
  onFileSelected: (file: File) => void;
  language: Language;
  isOptimizing: boolean;
  onOptimize: () => void;
  progress: number;
  progressLabel: string;
}

const textareaClass =
  'w-full px-4 py-3 text-sm rounded-xl border border-slate-200 bg-slate-50/50 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all resize-y leading-relaxed';

export function ResumeInputCard({
  resumeText,
  onResumeTextChange,
  jobDescription,
  onJobDescriptionChange,
  onClearText,
  onLoadExample,
  fileName,
  isParsingFile,
  onFileSelected,
  language,
  isOptimizing,
  onOptimize,
  progress,
  progressLabel,
}: ResumeInputCardProps) {
  const { m, locale } = useI18n();
  const isEnglish = language === 'en-US';
  const numberLocale = locale === 'en' ? 'en-US' : 'pt-BR';

  // Auditoria ATS instantânea enquanto o usuário digita ou importa um arquivo
  const analysis = useMemo(() => analyzeResume(resumeText, jobDescription), [resumeText, jobDescription]);
  const suggestions = useMemo(
    () => getSuggestions(analysis.checks, jobDescription.trim().length > 0),
    [analysis, jobDescription]
  );
  const hasText = resumeText.trim().length >= 30;

  return (
    <section
      aria-labelledby="input-heading"
      className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="input-heading" className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-indigo-600" aria-hidden="true" />
          {m.input.heading}
        </h2>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onLoadExample}
            disabled={isOptimizing}
            title={m.input.tryExampleHint}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700 disabled:opacity-50 cursor-pointer"
          >
            <Wand2 className="w-4 h-4" aria-hidden="true" />
            {m.input.tryExample}
          </button>
          {resumeText && (
            <button
              type="button"
              onClick={onClearText}
              className="text-sm text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
            >
              {m.input.clearText}
            </button>
          )}
        </div>
      </div>

      {/* Importação: o input fica visualmente oculto mas acessível por teclado */}
      <label className="flex items-center justify-between w-full px-4 py-3 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/40 hover:bg-indigo-50/80 cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-indigo-500/40">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-9 h-9 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
            {isParsingFile ? (
              <RefreshCw className="w-5 h-5 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="w-5 h-5" aria-hidden="true" />
            )}
          </div>
          <div className="truncate">
            <p className="text-sm font-semibold text-slate-800 truncate">
              {fileName ? m.input.importedFile(fileName) : m.input.importTitle}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">{m.input.importHint}</p>
          </div>
        </div>
        <span className="text-sm font-semibold text-indigo-600 shrink-0 ml-2" aria-hidden="true">
          {m.input.choose}
        </span>
        <input
          type="file"
          accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFileSelected(file);
            e.target.value = '';
          }}
          className="sr-only"
          disabled={isParsingFile}
          aria-label={m.input.importTitle}
          data-testid="file-input"
        />
      </label>

      <div>
        <div className="flex items-center justify-between mb-2">
          <label htmlFor="resume-text" className="text-sm font-semibold text-slate-700">
            {m.input.resumeLabel}
          </label>
          {hasText && (
            <span
              data-testid="live-score"
              className={`text-xs font-semibold px-2.5 py-0.5 rounded-md ${
                analysis.breakdown.total >= 85
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {m.input.liveScore} <strong>{analysis.breakdown.total}%</strong>
            </span>
          )}
        </div>
        <textarea
          id="resume-text"
          rows={8}
          maxLength={LIMITS.resumeMax}
          value={resumeText}
          onChange={(e) => onResumeTextChange(e.target.value)}
          placeholder={m.input.resumePlaceholder}
          className={textareaClass}
        />
        <p className="mt-1 text-right text-[11px] text-slate-400 tabular-nums">
          {resumeText.length.toLocaleString(numberLocale)} / {LIMITS.resumeMax.toLocaleString(numberLocale)}
        </p>
      </div>

      {hasText && (
        <SuggestionsList
          suggestions={suggestions}
          title={m.tips.heading(suggestions.length)}
          collapsible
        />
      )}

      <div>
        <div className="flex items-center justify-between mb-2">
          <label htmlFor="job-description" className="text-sm font-semibold text-slate-700">
            {m.input.jobLabel}
          </label>
          <span className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2.5 py-0.5 rounded-full">
            {m.input.recommended}
          </span>
        </div>
        <textarea
          id="job-description"
          rows={3}
          maxLength={LIMITS.jobDescriptionMax}
          value={jobDescription}
          onChange={(e) => onJobDescriptionChange(e.target.value)}
          placeholder={m.input.jobPlaceholder}
          className={textareaClass}
        />
      </div>

      <div className="space-y-3">
        <button
          type="button"
          onClick={onOptimize}
          disabled={isOptimizing}
          className="w-full py-3.5 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-80 disabled:cursor-wait text-white font-semibold text-base shadow-sm shadow-indigo-200 flex items-center justify-center gap-2.5 transition-all cursor-pointer"
        >
          {isOptimizing ? (
            <>
              <RefreshCw className="w-5 h-5 animate-spin" aria-hidden="true" />
              <span>{isEnglish ? m.input.optimizingEn : m.input.optimizing}</span>
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5" aria-hidden="true" />
              <span>{isEnglish ? m.input.optimizeEn : m.input.optimize}</span>
            </>
          )}
        </button>

        {isOptimizing && (
          <div className="p-3.5 rounded-xl bg-indigo-50/80 border border-indigo-100 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-indigo-900">
              <span className="truncate pr-2">{progressLabel}</span>
              <span className="shrink-0 tabular-nums text-indigo-600">{Math.round(progress)}%</span>
            </div>
            <ProgressBar value={progress} label={m.input.progressAria} />
          </div>
        )}
      </div>
    </section>
  );
}
