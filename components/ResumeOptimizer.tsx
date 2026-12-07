'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { track } from '@vercel/analytics';
import { ApiError, generateKit, optimizeResume } from '@/lib/api-client';
import { extractJobTerms, matchTerms } from '@/lib/ats-scorer';
import { detectImportKind, extractTextFromFile } from '@/lib/file-extractor';
import { useI18n } from '@/lib/i18n/context';
import { LIMITS } from '@/lib/limits';
import { parsePartialJson } from '@/lib/partial-json';
import { streamPhase, toPartialResume } from '@/lib/partial-resume';
import { resumeToPlainText } from '@/lib/resume-text';
import type { AnalysisResult, Language, StructuredResume } from '@/lib/resume-types';
import { SAMPLE_INPUT } from '@/lib/sample-data';
import {
  clearDraft,
  loadDraft,
  loadProfiles,
  MAX_PROFILES,
  saveDraft,
  saveProfiles,
  type SavedProfile,
} from '@/lib/storage';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { useOptimizationProgress, type StreamPhase } from '@/hooks/useOptimizationProgress';
import { useToast } from '@/hooks/useToast';
import { AppHeader } from './AppHeader';
import { CandidateKit, type CopyKind } from './CandidateKit';
import { ChangesView } from './ChangesView';
import { KeywordCoverage } from './KeywordCoverage';
import { ResumeEditor } from './ResumeEditor';
import { ResumeInputCard } from './ResumeInputCard';
import { ResumePreview } from './ResumePreview';
import { EmptyResult, GeneratingHeader, SheetSkeleton } from './ResultPlaceholder';
import { ResultToolbar, type ResultTab } from './ResultToolbar';
import { ScoreCard } from './ScoreCard';
import { Toast } from './Toast';

interface StreamState {
  chars: number;
  partial: StructuredResume | null;
  phase: StreamPhase;
}

const EMPTY_STREAM: StreamState = { chars: 0, partial: null, phase: 'resume' };

/**
 * Estado e orquestração do app. Renderizado apenas no cliente (ver ClientApp),
 * o que permite ler o localStorage já no estado inicial, sem efeitos de hidratação.
 */
export default function ResumeOptimizer() {
  const { m } = useI18n();

  const [initialDraft] = useState(loadDraft);
  const [resumeText, setResumeText] = useState(initialDraft.resumeText);
  const [jobDescription, setJobDescription] = useState(initialDraft.jobDescription);
  const [language, setLanguage] = useState<Language>(initialDraft.language);
  const [result, setResult] = useState<AnalysisResult | null>(initialDraft.result);
  const [profiles, setProfiles] = useState<SavedProfile[]>(loadProfiles);

  const [activeTab, setActiveTab] = useState<ResultTab>('preview');
  const [optimizingSince, setOptimizingSince] = useState<number | null>(null);
  const [stream, setStream] = useState<StreamState>(EMPTY_STREAM);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const [isGeneratingKit, setIsGeneratingKit] = useState(false);
  const [highlightKeywords, setHighlightKeywords] = useState(true);
  const [fileName, setFileName] = useState('');

  const rawStream = useRef('');
  const frame = useRef<number | null>(null);

  const { toast, showToast, dismiss } = useToast();
  const { copiedKey, copy } = useCopyToClipboard();

  const isOptimizing = optimizingSince !== null;
  // Tamanho esperado da resposta: o currículo reescrito + chaves JSON e listas finais
  const expectedChars = Math.round(resumeText.length * 1.4) + 1500;
  const { progress, stepIndex } = useOptimizationProgress(
    optimizingSince,
    stream.chars,
    expectedChars,
    stream.phase
  );

  const resultLanguage = result?.language ?? language;

  // Persiste o rascunho automaticamente no navegador (sistema externo → efeito sem setState)
  useEffect(() => {
    saveDraft({ resumeText, jobDescription, language, result });
  }, [resumeText, jobDescription, language, result]);

  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
  }, []);

  // Cobertura dos termos da vaga na versão otimizada (recalcula após edições manuais)
  const coverage = useMemo(() => {
    if (!result) return { matched: [], missing: [] };
    const terms = extractJobTerms(jobDescription);
    return matchTerms(resumeToPlainText(result.optimizedResume, resultLanguage), terms);
  }, [result, jobDescription, resultLanguage]);

  const describeError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError) {
        return err.code in m.errors ? m.errors[err.code as keyof typeof m.errors] : err.message;
      }
      return m.toast.unexpected;
    },
    [m]
  );

  const handleFile = async (file: File) => {
    const kind = detectImportKind(file);
    if (!kind) {
      showToast(m.toast.invalidFile, 'error');
      return;
    }

    setFileName(file.name);
    setIsParsingFile(true);
    setResult(null);

    try {
      let text = await extractTextFromFile(file, kind);
      if (!text) {
        showToast(m.toast.noText, 'error');
        return;
      }

      if (text.length > LIMITS.resumeMax) {
        text = text.slice(0, LIMITS.resumeMax);
        showToast(m.toast.truncated, 'error');
      } else {
        showToast(m.toast.imported(file.name));
      }
      setResumeText(text);
      track('file_imported', { kind });
    } catch (err) {
      console.error('[import] falha na extração', err);
      showToast(m.toast.readError, 'error');
    } finally {
      setIsParsingFile(false);
    }
  };

  /** Atualiza a prévia no máximo uma vez por quadro, mesmo com muitos trechos chegando. */
  const scheduleStreamUpdate = () => {
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      const parsed = parsePartialJson(rawStream.current);
      setStream({
        chars: rawStream.current.length,
        partial: toPartialResume(parsed),
        phase: streamPhase(parsed),
      });
    });
  };

  const optimize = async (targetLanguage: Language): Promise<boolean> => {
    if (resumeText.trim().length < LIMITS.resumeMin) {
      showToast(m.toast.tooShort(LIMITS.resumeMin), 'error');
      return false;
    }

    rawStream.current = '';
    setStream(EMPTY_STREAM);
    setOptimizingSince(Date.now());
    const startedAt = performance.now();

    try {
      const data = await optimizeResume({ resumeText, jobDescription, language: targetLanguage }, (text) => {
        rawStream.current += text;
        scheduleStreamUpdate();
      });

      setResult({ ...data, language: targetLanguage });
      setActiveTab('preview');
      showToast(targetLanguage === 'en-US' ? m.toast.optimizedEn : m.toast.optimized);
      track('optimize_success', {
        language: targetLanguage,
        scoreBefore: data.atsScoreBefore,
        scoreAfter: data.atsScoreAfter,
        hasJob: jobDescription.trim().length > 0,
        seconds: Math.round((performance.now() - startedAt) / 1000),
      });
      return true;
    } catch (err) {
      showToast(describeError(err), 'error');
      track('optimize_error', { code: err instanceof ApiError ? err.code : 'UNKNOWN' });
      return false;
    } finally {
      if (frame.current !== null) {
        cancelAnimationFrame(frame.current);
        frame.current = null;
      }
      setOptimizingSince(null);
      setStream(EMPTY_STREAM);
    }
  };

  const handleLanguageChange = async (newLang: Language) => {
    if (newLang === language || isOptimizing) return;
    const previous = language;
    setLanguage(newLang);
    // Com um resultado na tela, trocar o idioma regenera a versão traduzida.
    // Se a tradução falhar, volta ao idioma anterior para não misturar rótulos e conteúdo.
    if (result && resumeText.trim().length >= LIMITS.resumeMin) {
      const ok = await optimize(newLang);
      if (!ok) setLanguage(previous);
    }
  };

  const handleGenerateKit = async () => {
    if (!result) return;
    setIsGeneratingKit(true);
    try {
      const kit = await generateKit({
        resume: result.optimizedResume,
        jobDescription,
        language: resultLanguage,
      });
      setResult((prev) => (prev ? { ...prev, kit } : prev));
      showToast(m.toast.kitOk);
      track('kit_generated', { language: resultLanguage });
    } catch (err) {
      showToast(describeError(err), 'error');
    } finally {
      setIsGeneratingKit(false);
    }
  };

  const handleLoadExample = () => {
    const sample = SAMPLE_INPUT[language];
    setResumeText(sample.resume);
    setJobDescription(sample.job);
    setResult(null);
    setFileName('');
    showToast(m.toast.exampleLoaded);
    track('example_loaded', { language });
  };

  const handleReset = () => {
    clearDraft();
    setResumeText('');
    setJobDescription('');
    setResult(null);
    setFileName('');
    showToast(m.toast.reset);
  };

  const handleSaveProfile = (rawName: string): boolean => {
    const name = rawName.trim();
    if (!name) {
      showToast(m.toast.profileNameRequired, 'error');
      return false;
    }

    const existing = profiles.find((p) => p.name.toLowerCase() === name.toLowerCase());
    if (!existing && profiles.length >= MAX_PROFILES) {
      showToast(m.toast.profileLimit(MAX_PROFILES), 'error');
      return false;
    }

    const profile: SavedProfile = {
      id: existing?.id ?? crypto.randomUUID(),
      name,
      updatedAt: new Date().toLocaleDateString(),
      resumeText,
      jobDescription,
      language,
      result,
    };

    const updated = existing
      ? profiles.map((p) => (p.id === existing.id ? profile : p))
      : [...profiles, profile];

    setProfiles(updated);
    saveProfiles(updated);
    showToast(m.toast.profileSaved(name));
    return true;
  };

  const handleLoadProfile = (profile: SavedProfile) => {
    setResumeText(profile.resumeText);
    setJobDescription(profile.jobDescription);
    setLanguage(profile.language);
    setResult(profile.result);
    setActiveTab('preview');
    showToast(m.toast.profileLoaded(profile.name));
  };

  const handleDeleteProfile = (id: string) => {
    const updated = profiles.filter((p) => p.id !== id);
    setProfiles(updated);
    saveProfiles(updated);
    showToast(m.toast.profileRemoved);
  };

  const copyWithToast = async (text: string, key: string, label: string) => {
    const ok = await copy(text, key);
    showToast(ok ? m.toast.copied(label) : m.toast.clipboardError, ok ? 'success' : 'error');
  };

  const handleExportDocx = async () => {
    if (!result) return;
    setIsExportingDocx(true);
    try {
      const { downloadResumeDocx } = await import('@/lib/docx-generator');
      await downloadResumeDocx(result.optimizedResume, resultLanguage);
      showToast(m.toast.docxOk);
      track('export', { format: 'docx' });
    } catch {
      showToast(m.toast.docxError, 'error');
    } finally {
      setIsExportingDocx(false);
    }
  };

  const handlePrint = () => {
    setActiveTab('preview');
    track('export', { format: 'pdf' });
    // Espera a aba da folha A4 renderizar antes de abrir a impressão
    requestAnimationFrame(() => window.print());
  };

  const updateResume = (resume: StructuredResume) => {
    setResult((prev) => (prev ? { ...prev, optimizedResume: resume } : prev));
  };

  const renderResultArea = () => {
    if (isOptimizing) {
      return (
        <>
          <GeneratingHeader progress={progress} stepIndex={stepIndex} />
          {stream.partial?.fullName ? (
            <div className="bg-slate-200/60 p-3 sm:p-6 rounded-2xl border border-slate-200/80 overflow-x-auto">
              <ResumePreview resume={stream.partial} language={language} streaming />
            </div>
          ) : (
            <SheetSkeleton />
          )}
        </>
      );
    }

    if (!result) return <EmptyResult onLoadExample={handleLoadExample} />;

    return (
      <>
        <ResultToolbar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          copied={copiedKey === 'plain'}
          onCopyText={() =>
            copyWithToast(resumeToPlainText(result.optimizedResume, resultLanguage), 'plain', m.toast.labels.plain)
          }
          isExportingDocx={isExportingDocx}
          onExportDocx={handleExportDocx}
          onPrint={handlePrint}
        />

        <div id="result-panel" role="tabpanel" aria-labelledby={`tab-${activeTab}`} className="space-y-4">
          {activeTab === 'preview' && (
            <>
              <KeywordCoverage
                matched={coverage.matched}
                missing={coverage.missing}
                enabled={highlightKeywords}
                onToggle={setHighlightKeywords}
              />
              <div className="bg-slate-200/60 p-3 sm:p-6 rounded-2xl border border-slate-200/80 overflow-x-auto print:overflow-visible print:bg-white print:p-0 print:border-none">
                <ResumePreview
                  resume={result.optimizedResume}
                  language={resultLanguage}
                  highlightTerms={highlightKeywords ? coverage.matched : undefined}
                />
              </div>
            </>
          )}

          {activeTab === 'changes' && <ChangesView rewrites={result.rewrites ?? []} />}

          {activeTab === 'kit' && (
            <CandidateKit
              kit={result.kit}
              isGenerating={isGeneratingKit}
              onGenerate={handleGenerateKit}
              copiedKey={copiedKey}
              onCopy={(text: string, key: CopyKind) => copyWithToast(text, key, m.toast.labels[key])}
            />
          )}

          {activeTab === 'edit' && (
            <ResumeEditor
              resume={result.optimizedResume}
              onChange={updateResume}
              onDone={() => setActiveTab('preview')}
            />
          )}
        </div>
      </>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 selection:bg-indigo-100 selection:text-indigo-900">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-white focus:rounded-lg focus:shadow"
      >
        {m.skipToContent}
      </a>

      <Toast toast={toast} onDismiss={dismiss} />

      <AppHeader
        language={language}
        onLanguageChange={handleLanguageChange}
        isOptimizing={isOptimizing}
        canSaveProfile={resumeText.trim().length > 0}
        profiles={profiles}
        onSaveProfile={handleSaveProfile}
        onLoadProfile={handleLoadProfile}
        onDeleteProfile={handleDeleteProfile}
        onReset={handleReset}
      />

      <main id="conteudo" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 print:p-0 print:max-w-none">
        <h1 className="sr-only">{m.srTitle}</h1>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start print:block">
          <div className="lg:col-span-5 space-y-6 print:hidden">
            <ResumeInputCard
              resumeText={resumeText}
              onResumeTextChange={setResumeText}
              jobDescription={jobDescription}
              onJobDescriptionChange={setJobDescription}
              onClearText={() => {
                setResumeText('');
                setResult(null);
                setFileName('');
              }}
              onLoadExample={handleLoadExample}
              fileName={fileName}
              isParsingFile={isParsingFile}
              onFileSelected={handleFile}
              language={language}
              isOptimizing={isOptimizing}
              onOptimize={() => optimize(language)}
              progress={progress}
              progressLabel={m.progress.steps[stepIndex]}
            />
            {result && !isOptimizing && (
              <ScoreCard result={result} language={resultLanguage} jobDescription={jobDescription} />
            )}
          </div>

          <div className="lg:col-span-7 space-y-4">{renderResultArea()}</div>
        </div>
      </main>

      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 text-center text-xs text-slate-400 print:hidden">
        <p>{m.footer}</p>
        <p className="mt-1">{m.copyright(new Date().getFullYear())}</p>
      </footer>
    </div>
  );
}
