'use client';

import { useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { evaluateAtsScore } from '@/lib/ats-scorer';
import { LIMITS } from '@/lib/limits';
import { resumeToPlainText } from '@/lib/resume-text';
import type { AnalysisResult, Language, StructuredResume } from '@/lib/resume-types';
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
import { PROGRESS_STEPS, useOptimizationProgress } from '@/hooks/useOptimizationProgress';
import { useToast } from '@/hooks/useToast';
import { AppHeader } from './AppHeader';
import { CandidateKit } from './CandidateKit';
import { ProgressBar } from './ProgressBar';
import { ResumeEditor } from './ResumeEditor';
import { ResumeInputCard } from './ResumeInputCard';
import { ResumePreview } from './ResumePreview';
import { EmptyResult, GeneratingResult } from './ResultPlaceholder';
import { ResultToolbar, type ResultTab } from './ResultToolbar';
import { ScoreCard } from './ScoreCard';
import { Toast } from './Toast';

/**
 * Estado e orquestração do app. Renderizado apenas no cliente (ver ClientApp),
 * o que permite ler o localStorage já no estado inicial, sem efeitos de hidratação.
 */
export default function ResumeOptimizer() {
  const [initialDraft] = useState(loadDraft);
  const [resumeText, setResumeText] = useState(initialDraft.resumeText);
  const [jobDescription, setJobDescription] = useState(initialDraft.jobDescription);
  const [language, setLanguage] = useState<Language>(initialDraft.language);
  const [result, setResult] = useState<AnalysisResult | null>(initialDraft.result);
  const [profiles, setProfiles] = useState<SavedProfile[]>(loadProfiles);

  const [activeTab, setActiveTab] = useState<ResultTab>('preview');
  const [optimizingSince, setOptimizingSince] = useState<number | null>(null);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const [fileName, setFileName] = useState('');

  const { toast, showToast, dismiss } = useToast();
  const { copiedKey, copy } = useCopyToClipboard();
  const { progress, stepIndex } = useOptimizationProgress(optimizingSince);

  const isOptimizing = optimizingSince !== null;
  const steps = PROGRESS_STEPS[language];

  // Auditoria ATS instantânea enquanto o usuário digita ou importa um PDF
  const liveScore = useMemo(
    () => evaluateAtsScore(resumeText, jobDescription),
    [resumeText, jobDescription]
  );

  // Persiste o rascunho automaticamente no navegador (sistema externo → efeito sem setState)
  useEffect(() => {
    saveDraft({ resumeText, jobDescription, language, result });
  }, [resumeText, jobDescription, language, result]);

  const handleFile = async (file: File) => {
    const isTxt = file.name.toLowerCase().endsWith('.txt') || file.type === 'text/plain';
    const isPdf = file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';
    if (!isTxt && !isPdf) {
      showToast('Envie um arquivo .PDF ou .TXT válido.', 'error');
      return;
    }

    setFileName(file.name);
    setIsParsingFile(true);
    setResult(null);

    try {
      let text: string;
      if (isTxt) {
        text = (await file.text()).trim();
      } else {
        const { extractTextFromPdf } = await import('@/lib/pdf-extractor');
        text = await extractTextFromPdf(file);
      }

      if (!text) {
        showToast('Não foi possível extrair texto deste arquivo. É um PDF escaneado (imagem)?', 'error');
        return;
      }

      if (text.length > LIMITS.resumeMax) {
        text = text.slice(0, LIMITS.resumeMax);
        showToast('Arquivo muito longo: o texto foi truncado no limite permitido.', 'error');
      } else {
        showToast(`"${file.name}" importado com sucesso!`);
      }
      setResumeText(text);
    } catch (err) {
      console.error('[pdf] falha na extração', err);
      showToast('Erro ao ler o arquivo. Tente colar o texto manualmente.', 'error');
    } finally {
      setIsParsingFile(false);
    }
  };

  const optimize = async (targetLanguage: Language): Promise<boolean> => {
    if (resumeText.trim().length < LIMITS.resumeMin) {
      showToast(`Insira um currículo com pelo menos ${LIMITS.resumeMin} caracteres.`, 'error');
      return false;
    }

    setOptimizingSince(Date.now());
    try {
      const response = await fetch('/api/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText, jobDescription, language: targetLanguage }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || 'Falha ao otimizar currículo.');
      }

      setResult(data as AnalysisResult);
      setActiveTab('preview');
      showToast(
        targetLanguage === 'en-US'
          ? 'Currículo traduzido e otimizado para EN-US!'
          : 'Currículo otimizado para o padrão ATS!'
      );
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro inesperado ao otimizar.', 'error');
      return false;
    } finally {
      setOptimizingSince(null);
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

  const handleReset = () => {
    clearDraft();
    setResumeText('');
    setJobDescription('');
    setResult(null);
    setFileName('');
    showToast('Rascunho atual limpo.');
  };

  const handleSaveProfile = (rawName: string): boolean => {
    const name = rawName.trim();
    if (!name) {
      showToast('Digite um nome para identificar o perfil.', 'error');
      return false;
    }

    const existing = profiles.find((p) => p.name.toLowerCase() === name.toLowerCase());
    if (!existing && profiles.length >= MAX_PROFILES) {
      showToast(`Limite de ${MAX_PROFILES} perfis atingido. Exclua um antes de salvar outro.`, 'error');
      return false;
    }

    const profile: SavedProfile = {
      id: existing?.id ?? crypto.randomUUID(),
      name,
      updatedAt: new Date().toLocaleDateString('pt-BR'),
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
    showToast(`Perfil "${name}" salvo no navegador!`);
    return true;
  };

  const handleLoadProfile = (profile: SavedProfile) => {
    setResumeText(profile.resumeText);
    setJobDescription(profile.jobDescription);
    setLanguage(profile.language);
    setResult(profile.result);
    setActiveTab('preview');
    showToast(`Perfil "${profile.name}" carregado.`);
  };

  const handleDeleteProfile = (id: string) => {
    const updated = profiles.filter((p) => p.id !== id);
    setProfiles(updated);
    saveProfiles(updated);
    showToast('Perfil removido.');
  };

  const copyWithToast = async (text: string, key: string, label: string) => {
    const ok = await copy(text, key);
    showToast(ok ? `${label} copiado!` : 'Não foi possível acessar a área de transferência.', ok ? 'success' : 'error');
  };

  const handleExportDocx = async () => {
    if (!result) return;
    setIsExportingDocx(true);
    try {
      const { downloadResumeDocx } = await import('@/lib/docx-generator');
      await downloadResumeDocx(result.optimizedResume, language);
      showToast('Arquivo .DOCX gerado com sucesso!');
    } catch {
      showToast('Erro ao gerar arquivo Word (.DOCX).', 'error');
    } finally {
      setIsExportingDocx(false);
    }
  };

  const updateResume = (resume: StructuredResume) => {
    setResult((prev) => (prev ? { ...prev, optimizedResume: resume } : prev));
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 selection:bg-indigo-100 selection:text-indigo-900">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-white focus:rounded-lg focus:shadow"
      >
        Pular para o conteúdo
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
        <h1 className="sr-only">ATSBoost AI: otimizador de currículos para sistemas ATS</h1>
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
              fileName={fileName}
              isParsingFile={isParsingFile}
              onFileSelected={handleFile}
              liveScore={liveScore}
              language={language}
              isOptimizing={isOptimizing}
              onOptimize={() => optimize(language)}
              progress={progress}
              progressLabel={steps[stepIndex]}
            />
            {result && <ScoreCard result={result} />}
          </div>

          <div className="lg:col-span-7 space-y-4">
            {!result ? (
              isOptimizing ? (
                <GeneratingResult language={language} progress={progress} steps={steps} stepIndex={stepIndex} />
              ) : (
                <EmptyResult />
              )
            ) : (
              <>
                <ResultToolbar
                  activeTab={activeTab}
                  onTabChange={setActiveTab}
                  copied={copiedKey === 'plain'}
                  onCopyText={() =>
                    copyWithToast(
                      resumeToPlainText(result.optimizedResume, language),
                      'plain',
                      'Texto formatado para ATS'
                    )
                  }
                  isExportingDocx={isExportingDocx}
                  onExportDocx={handleExportDocx}
                  onPrint={() => window.print()}
                />

                <div id="result-panel" role="tabpanel" aria-labelledby={`tab-${activeTab}`}>
                  {activeTab === 'preview' && (
                    <div className="relative bg-slate-200/60 p-3 sm:p-6 rounded-2xl border border-slate-200/80 overflow-x-auto print:overflow-visible print:bg-white print:p-0 print:border-none">
                      {isOptimizing && (
                        <div
                          aria-busy="true"
                          className="absolute inset-0 z-10 bg-white/85 backdrop-blur-xs rounded-2xl flex flex-col items-center justify-center p-6 text-center gap-3 print:hidden"
                        >
                          <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin" aria-hidden="true" />
                          <p className="text-base font-bold text-slate-900">
                            {language === 'en-US'
                              ? 'Traduzindo todo o currículo para Inglês (EN-US)...'
                              : 'Atualizando currículo otimizado...'}
                          </p>
                          <p className="text-xs font-medium text-slate-600 max-w-sm">{steps[stepIndex]}</p>
                          <div className="w-full max-w-xs mt-1">
                            <ProgressBar value={progress} label="Progresso da tradução" trackClassName="bg-slate-200" />
                          </div>
                        </div>
                      )}
                      <ResumePreview resume={result.optimizedResume} language={language} />
                    </div>
                  )}

                  {activeTab === 'kit' && (
                    <CandidateKit result={result} copiedKey={copiedKey} onCopy={copyWithToast} />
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
            )}
          </div>
        </div>
      </main>

      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 text-center text-xs text-slate-400 print:hidden">
        Seus dados ficam no seu navegador. O texto só é enviado à IA quando você clica em otimizar.
      </footer>
    </div>
  );
}
