'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  FileText,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Download,
  Copy,
  Check,
  Briefcase,
  Target,
  RefreshCw,
  Eye,
  Edit3,
  Award,
  Upload,
  Trash2,
  FolderGit2,
  Mail,
  Bookmark,
  Plus,
  X,
  FileSpreadsheet,
} from 'lucide-react';
import {
  evaluateAtsScore,
  StructuredResume,
  ResumeExperience,
  ResumeProject,
} from '@/lib/ats-scorer';
import { downloadResumeDocx } from '@/lib/docx-generator';

interface AnalysisResult {
  atsScoreBefore: number;
  atsScoreAfter: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  improvements: string[];
  coverLetter: string;
  linkedinHeadline: string;
  linkedinAbout: string;
  optimizedResume: StructuredResume;
}

interface SavedProfile {
  id: string;
  name: string;
  updatedAt: string;
  resumeText: string;
  jobDescription: string;
  language: 'pt-BR' | 'en-US';
  result: AnalysisResult | null;
}

const DRAFT_STORAGE_KEY = 'curriculos_ats_draft_v3';
const PROFILES_STORAGE_KEY = 'curriculos_ats_profiles_v1';
const MAX_PROFILES = 3;

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  );
}

export default function Home() {
  const [resumeText, setResumeText] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [language, setLanguage] = useState<'pt-BR' | 'en-US'>('pt-BR');
  const [activeTab, setActiveTab] = useState<'preview' | 'kit' | 'edit'>('preview');

  const [isOptimizing, setIsOptimizing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isParsingPdf, setIsParsingPdf] = useState(false);
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const [pdfFileName, setPdfFileName] = useState('');

  const [copiedItem, setCopiedItem] = useState<string | null>(null);
  const [notification, setNotification] = useState<{
    msg: string;
    type: 'success' | 'error';
  } | null>(null);

  const [result, setResult] = useState<AnalysisResult | null>(null);

  // Perfis salvos localmente (até 3)
  const [profiles, setProfiles] = useState<SavedProfile[]>([]);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [profileNameInput, setProfileNameInput] = useState('');

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 4500);
  };

  // Auditoria ATS instantânea no navegador enquanto o usuário digita ou importa PDF
  const liveScore = useMemo(
    () => evaluateAtsScore(resumeText, jobDescription),
    [resumeText, jobDescription]
  );

  // Progresso visual assintótico durante o processamento da IA
  useEffect(() => {
    if (!isOptimizing) {
      setProgress(0);
      return;
    }

    setProgress(10);
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev < 32) return prev + 6;
        if (prev < 62) return prev + 3.5;
        if (prev < 84) return prev + 1.5;
        if (prev < 95) return Number((prev + 0.4).toFixed(1));
        return prev;
      });
    }, 350);

    return () => clearInterval(interval);
  }, [isOptimizing]);

  const progressSteps = useMemo(() => {
    if (language === 'en-US') {
      return [
        'Scanning resume sections and ATS parsing structure...',
        'Translating & rewriting experiences with action verbs...',
        'Matching keywords and projects to target role...',
        'Building A4 layout, Cover Letter & LinkedIn profile...',
      ];
    }
    return [
      'Auditando estrutura e seções reconhecidas por robôs ATS...',
      'Reescrevendo experiências com verbos de ação e métricas...',
      'Alinhando palavras-chave e projetos com a vaga alvo...',
      'Montando Folha A4, Carta de Apresentação e LinkedIn...',
    ];
  }, [language]);

  const currentStepIndex =
    progress < 30 ? 0 : progress < 60 ? 1 : progress < 84 ? 2 : 3;

  // Carrega rascunho e perfis salvos do localStorage
  useEffect(() => {
    try {
      const savedDraft = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (savedDraft) {
        const parsed = JSON.parse(savedDraft);
        if (parsed.resumeText) setResumeText(parsed.resumeText);
        if (parsed.jobDescription) setJobDescription(parsed.jobDescription);
        if (parsed.language) setLanguage(parsed.language);
        if (parsed.result) setResult(parsed.result);
      }

      const savedProfiles = localStorage.getItem(PROFILES_STORAGE_KEY);
      if (savedProfiles) {
        const parsedProfiles = JSON.parse(savedProfiles);
        if (Array.isArray(parsedProfiles)) setProfiles(parsedProfiles);
      }
    } catch {
      // Ignora erro de leitura
    }
  }, []);

  // Salva rascunho atual automaticamente
  useEffect(() => {
    try {
      localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ resumeText, jobDescription, language, result })
      );
    } catch {
      // Ignora erro de escrita
    }
  }, [resumeText, jobDescription, language, result]);

  const handleSaveProfile = () => {
    const trimmedName = profileNameInput.trim();
    if (!trimmedName) {
      showToast('Digite um nome para identificar o perfil.', 'error');
      return;
    }

    const existingIndex = profiles.findIndex(
      (p) => p.name.toLowerCase() === trimmedName.toLowerCase()
    );

    if (existingIndex === -1 && profiles.length >= MAX_PROFILES) {
      showToast(
        `Limite de ${MAX_PROFILES} perfis atingido. Exclua um antes de salvar novo.`,
        'error'
      );
      return;
    }

    const newProfile: SavedProfile = {
      id: existingIndex !== -1 ? profiles[existingIndex].id : Date.now().toString(),
      name: trimmedName,
      updatedAt: new Date().toLocaleDateString('pt-BR'),
      resumeText,
      jobDescription,
      language,
      result,
    };

    const updated =
      existingIndex !== -1
        ? profiles.map((p, i) => (i === existingIndex ? newProfile : p))
        : [...profiles, newProfile];

    setProfiles(updated);
    localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(updated));
    setProfileNameInput('');
    setShowSaveModal(false);
    showToast(`Perfil "${trimmedName}" salvo no navegador!`);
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
    localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(updated));
    showToast('Perfil removido.');
  };

  // Extrai texto do PDF direto no navegador preservando palavras e quebras de linha reais
  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.endsWith('.txt')) {
      showToast('Envie um arquivo .PDF ou .TXT válido.', 'error');
      return;
    }

    setPdfFileName(file.name);
    setIsParsingPdf(true);
    setResult(null);

    try {
      if (file.name.endsWith('.txt')) {
        const text = await file.text();
        setResumeText(text);
        showToast('Arquivo TXT carregado com sucesso!');
        return;
      }

      const pdfjsLib = await import('pdfjs-dist');
      pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

      let extractedText = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();

        let lastY: number | null = null;
        let lastEndX: number | null = null;
        let pageText = '';

        for (const item of content.items) {
          if (!('str' in item) || !item.str) continue;
          const currentX = 'transform' in item ? item.transform[4] : null;
          const currentY = 'transform' in item ? item.transform[5] : null;
          const itemWidth =
            'width' in item && typeof item.width === 'number' ? item.width : 0;

          if (lastY !== null && currentY !== null && Math.abs(currentY - lastY) > 4) {
            pageText += '\n';
            lastEndX = null;
          } else if (
            pageText.length > 0 &&
            !pageText.endsWith('\n') &&
            !pageText.endsWith(' ') &&
            !item.str.startsWith(' ')
          ) {
            const gap =
              currentX !== null && lastEndX !== null ? currentX - lastEndX : 3;
            if (gap > 1.8) {
              pageText += ' ';
            }
          }

          pageText += item.str;
          if (currentY !== null) lastY = currentY;
          if (currentX !== null) lastEndX = currentX + itemWidth;
        }

        extractedText += pageText + '\n\n';
      }

      const cleanedExtracted = extractedText
        .replace(
          /(?<![\p{L}])(?:[\p{Lu}][ \t]){2,}[\p{Lu}](?![\p{L}])/gu,
          (match) => match.replace(/[ \t]/g, '')
        )
        .trim();

      if (!cleanedExtracted) {
        showToast('Não foi possível extrair texto deste PDF.', 'error');
      } else {
        setResumeText(cleanedExtracted);
        showToast(`PDF "${file.name}" extraído com sucesso!`);
      }
    } catch {
      showToast('Erro ao ler PDF. Tente colar o texto manualmente.', 'error');
    } finally {
      setIsParsingPdf(false);
      e.target.value = '';
    }
  };

  // Envia para a rota /api/optimize
  const handleOptimize = async (targetLanguage: 'pt-BR' | 'en-US' = language) => {
    if (!resumeText.trim() || resumeText.trim().length < 50) {
      showToast('Insira um currículo com pelo menos 50 caracteres.', 'error');
      return;
    }

    setIsOptimizing(true);

    try {
      const response = await fetch('/api/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeText,
          jobDescription,
          language: targetLanguage,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Falha ao otimizar currículo.');
      }

      setProgress(100);
      setResult(data);
      setActiveTab('preview');
      showToast(
        targetLanguage === 'en-US'
          ? 'Currículo traduzido e otimizado para EN-US!'
          : 'Currículo otimizado para o padrão ATS!'
      );
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : 'Erro inesperado ao otimizar.',
        'error'
      );
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleLanguageSwitch = (newLang: 'pt-BR' | 'en-US') => {
    if (newLang === language) return;
    setLanguage(newLang);

    if (result && resumeText.trim().length >= 50 && !isOptimizing) {
      handleOptimize(newLang);
    }
  };

  const handleReset = () => {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    setResumeText('');
    setJobDescription('');
    setResult(null);
    setPdfFileName('');
    showToast('Rascunho atual limpo.');
  };

  const copyWithFeedback = (text: string, key: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedItem(key);
    showToast(`${label} copiado!`);
    setTimeout(() => setCopiedItem(null), 2500);
  };

  const handleCopyPlainText = () => {
    if (!result) return;
    const r = result.optimizedResume;
    const labels =
      language === 'en-US'
        ? {
            summary: 'PROFESSIONAL SUMMARY',
            experience: 'WORK EXPERIENCE',
            projects: 'KEY PROJECTS',
            education: 'EDUCATION',
            skills: 'TECHNICAL SKILLS',
          }
        : {
            summary: 'RESUMO PROFISSIONAL',
            experience: 'EXPERIÊNCIA PROFISSIONAL',
            projects: 'PROJETOS RELEVANTES',
            education: 'FORMAÇÃO ACADÊMICA',
            skills: 'COMPETÊNCIAS TÉCNICAS',
          };

    const projectsBlock =
      r.projects && r.projects.length > 0
        ? `\n\n${labels.projects}\n${r.projects
            .map(
              (p) =>
                `${p.name} — ${p.stack}${p.url ? ` (${p.url})` : ''}\n${p.description}`
            )
            .join('\n\n')}`
        : '';

    const plain = `${r.fullName}
${r.title}
${r.contact}

${labels.summary}
${r.summary}

${labels.experience}
${r.experience
  .map(
    (exp) =>
      `${exp.role} | ${exp.company} (${exp.period})\n${exp.bullets
        .map((b) => `• ${b}`)
        .join('\n')}`
  )
  .join('\n\n')}${projectsBlock}

${labels.education}
${r.education.map((edu) => `${edu.degree} - ${edu.institution} (${edu.year})`).join('\n')}

${labels.skills}
${r.skills.join(' • ')}`;

    copyWithFeedback(plain, 'plain', 'Texto formatado para ATS');
  };

  const handleExportDocx = async () => {
    if (!result) return;
    setIsExportingDocx(true);
    try {
      await downloadResumeDocx(result.optimizedResume, language);
      showToast('Arquivo .DOCX gerado com sucesso!');
    } catch {
      showToast('Erro ao gerar arquivo Word (.DOCX).', 'error');
    } finally {
      setIsExportingDocx(false);
    }
  };

  const handlePrintPDF = () => {
    window.print();
  };

  // Helpers de edição completa
  const updateResumeField = <K extends keyof StructuredResume>(
    field: K,
    value: StructuredResume[K]
  ) => {
    if (!result) return;
    setResult({
      ...result,
      optimizedResume: {
        ...result.optimizedResume,
        [field]: value,
      },
    });
  };

  const updateExperienceItem = (index: number, updated: ResumeExperience) => {
    if (!result) return;
    const next = [...result.optimizedResume.experience];
    next[index] = updated;
    updateResumeField('experience', next);
  };

  const updateProjectItem = (index: number, updated: ResumeProject) => {
    if (!result) return;
    const current = result.optimizedResume.projects || [];
    const next = [...current];
    next[index] = updated;
    updateResumeField('projects', next);
  };

  const addNewProject = () => {
    if (!result) return;
    const current = result.optimizedResume.projects || [];
    updateResumeField('projects', [
      ...current,
      { name: 'Novo Projeto', stack: 'Next.js, TypeScript', url: '', description: '' },
    ]);
  };

  const removeProject = (index: number) => {
    if (!result) return;
    const current = result.optimizedResume.projects || [];
    updateResumeField(
      'projects',
      current.filter((_, i) => i !== index)
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-indigo-100 selection:text-indigo-900">
      {/* Regras de Impressão A4 sem corte entre páginas */}
      <style>{`
        @media print {
          html, body {
            background: #ffffff !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          #ats-printable-resume {
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            box-shadow: none !important;
            border: none !important;
            letter-spacing: normal !important;
          }
          #ats-printable-resume h1,
          #ats-printable-resume h2,
          #ats-printable-resume h3 {
            break-after: avoid;
            page-break-after: avoid;
            letter-spacing: normal !important;
          }
          #ats-printable-resume li,
          #ats-printable-resume p,
          #ats-printable-resume .print-avoid-break {
            break-inside: avoid;
            page-break-inside: avoid;
          }
          @page {
            size: A4;
            margin: 15mm 18mm;
          }
        }
      `}</style>

      {/* Notificação Flutuante */}
      {notification && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-lg border text-sm font-medium transition-all print:hidden ${
            notification.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-slate-900 border-slate-700 text-white'
          }`}
        >
          {notification.type === 'error' ? (
            <AlertTriangle className="w-5 h-5 text-red-500 shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          )}
          <span>{notification.msg}</span>
        </div>
      )}

      {/* Navbar Superior */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-sm shadow-indigo-200">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-xl tracking-tight text-slate-900">
                ATS<span className="text-indigo-600">Boost</span> AI
              </span>
              <span className="hidden md:inline-block ml-3 text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                Otimizador de Currículos
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Botão Salvar Perfil */}
            <button
              onClick={() => setShowSaveModal(!showSaveModal)}
              disabled={!resumeText.trim()}
              title="Salvar até 3 perfis de currículo no navegador"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-slate-700 transition-colors cursor-pointer"
            >
              <Bookmark className="w-4 h-4 text-indigo-600" />
              <span className="hidden sm:inline">
                Salvar Perfil ({profiles.length}/{MAX_PROFILES})
              </span>
            </button>

            {/* Seletor de Idioma */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-sm font-semibold">
              <button
                onClick={() => handleLanguageSwitch('pt-BR')}
                disabled={isOptimizing}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  language === 'pt-BR'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                PT-BR
              </button>
              <button
                onClick={() => handleLanguageSwitch('en-US')}
                disabled={isOptimizing}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  language === 'en-US'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                EN-US
              </button>
            </div>

            <button
              onClick={handleReset}
              title="Limpar rascunho atual"
              className="p-2.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-xl border border-transparent hover:border-red-100 transition-colors cursor-pointer"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Barra de Perfis Salvos / Modal inline */}
        {(showSaveModal || profiles.length > 0) && (
          <div className="bg-slate-50 border-t border-slate-200/80 px-4 sm:px-6 lg:px-8 py-2.5">
            <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Perfis Salvos:
                </span>
                {profiles.length === 0 ? (
                  <span className="text-xs text-slate-400">Nenhum perfil salvo ainda</span>
                ) : (
                  profiles.map((prof) => (
                    <div
                      key={prof.id}
                      className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-700 shadow-2xs"
                    >
                      <button
                        onClick={() => handleLoadProfile(prof)}
                        className="hover:text-indigo-600 font-semibold cursor-pointer"
                      >
                        {prof.name}
                      </button>
                      <span className="text-[10px] text-slate-400">({prof.language})</span>
                      <button
                        onClick={() => handleDeleteProfile(prof.id)}
                        title="Excluir perfil"
                        className="text-slate-400 hover:text-red-500 ml-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {showSaveModal && (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={profileNameInput}
                    onChange={(e) => setProfileNameInput(e.target.value)}
                    placeholder="Ex: Full-Stack Senior"
                    className="px-3 py-1 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-indigo-500"
                    onKeyDown={(e) => e.key === 'Enter' && handleSaveProfile()}
                  />
                  <button
                    onClick={handleSaveProfile}
                    className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Confirmar
                  </button>
                  <button
                    onClick={() => setShowSaveModal(false)}
                    className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Conteúdo Principal */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 print:p-0 print:max-w-none">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start print:block">
          {/* COLUNA ESQUERDA: Entradas e Diagnóstico */}
          <div className="lg:col-span-5 space-y-6 print:hidden">
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-indigo-600" />
                  1. Dados do Currículo e Vaga
                </h2>
                {resumeText && (
                  <button
                    onClick={() => {
                      setResumeText('');
                      setResult(null);
                      setPdfFileName('');
                    }}
                    className="text-sm text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                  >
                    Limpar texto
                  </button>
                )}
              </div>

              {/* Upload de PDF */}
              <label className="flex items-center justify-between w-full px-4 py-3 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/40 hover:bg-indigo-50/80 cursor-pointer transition-colors">
                <div className="flex items-center gap-3 overflow-hidden">
                  <div className="w-9 h-9 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                    {isParsingPdf ? (
                      <RefreshCw className="w-5 h-5 animate-spin" />
                    ) : (
                      <Upload className="w-5 h-5" />
                    )}
                  </div>
                  <div className="truncate">
                    <p className="text-sm font-semibold text-slate-800 truncate">
                      {pdfFileName
                        ? `Arquivo: ${pdfFileName}`
                        : 'Importar currículo em PDF ou TXT'}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Extração instantânea direto no navegador
                    </p>
                  </div>
                </div>
                <span className="text-sm font-semibold text-indigo-600 shrink-0 ml-2">
                  Escolher
                </span>
                <input
                  type="file"
                  accept=".pdf,.txt"
                  onChange={handlePdfUpload}
                  className="hidden"
                  disabled={isParsingPdf}
                />
              </label>

              {/* Texto do Currículo */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-semibold text-slate-700">
                    Seu Currículo Atual
                  </label>
                  {resumeText.trim().length >= 30 && (
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-md ${
                        liveScore.total >= 85
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      Leitura ATS atual: <strong>{liveScore.total}%</strong>
                    </span>
                  )}
                </div>
                <textarea
                  rows={8}
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  placeholder="Cole aqui o texto do seu currículo atual ou importe um PDF acima..."
                  className="w-full px-4 py-3 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all resize-y leading-relaxed"
                />
              </div>

              {/* Descrição da Vaga */}
              <div>
                <label className="flex items-center justify-between text-sm font-semibold text-slate-700 mb-2">
                  <span>Descrição da Vaga Alvo</span>
                  <span className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2.5 py-0.5 rounded-full">
                    Recomendado
                  </span>
                </label>
                <textarea
                  rows={3}
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Cole os requisitos da vaga para alinhar palavras-chave e gerar carta personalizada..."
                  className="w-full px-4 py-3 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all resize-y leading-relaxed"
                />
              </div>

              {/* Botão Otimizar */}
              <div className="space-y-3">
                <button
                  onClick={() => handleOptimize(language)}
                  disabled={isOptimizing}
                  className="w-full py-3.5 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-500 text-white font-semibold text-base shadow-sm shadow-indigo-200 flex items-center justify-center gap-2.5 transition-all cursor-pointer"
                >
                  {isOptimizing ? (
                    <>
                      <RefreshCw className="w-5 h-5 animate-spin" />
                      <span>
                        {language === 'en-US'
                          ? 'Traduzindo e Otimizando (EN-US)...'
                          : 'Otimizando Currículo com IA...'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5" />
                      <span>
                        {language === 'en-US'
                          ? 'Otimizar e Traduzir para Inglês'
                          : 'Otimizar Currículo com IA'}
                      </span>
                    </>
                  )}
                </button>

                {/* Barra de Progresso Ativa */}
                {isOptimizing && (
                  <div className="p-3.5 rounded-xl bg-indigo-50/80 border border-indigo-100 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-indigo-900">
                      <span className="truncate pr-2">
                        {progressSteps[currentStepIndex]}
                      </span>
                      <span className="shrink-0 tabular-nums text-indigo-600">
                        {Math.round(progress)}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-indigo-200/70 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 rounded-full transition-all duration-300 ease-out"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Card de Score ATS & Diagnóstico */}
            {result && (
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Target className="w-5 h-5 text-emerald-600" />
                    Score de Compatibilidade ATS
                  </h3>
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
                    Auditoria Real
                  </span>
                </div>

                {/* Comparativo Antes x Depois com cores dinâmicas */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="text-sm text-slate-600 font-medium">Currículo Original</div>
                    <div className="mt-1.5 flex items-baseline gap-2">
                      <span
                        className={`text-3xl font-extrabold ${
                          result.atsScoreBefore >= 80
                            ? 'text-emerald-600'
                            : result.atsScoreBefore >= 60
                              ? 'text-amber-600'
                              : 'text-rose-600'
                        }`}
                      >
                        {result.atsScoreBefore}%
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        {result.atsScoreBefore >= 80
                          ? 'Já estruturado'
                          : result.atsScoreBefore >= 60
                            ? 'Risco moderado'
                            : 'Alto risco'}
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full mt-3 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          result.atsScoreBefore >= 80
                            ? 'bg-emerald-500'
                            : result.atsScoreBefore >= 60
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                        }`}
                        style={{ width: `${result.atsScoreBefore}%` }}
                      />
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
                    <div className="text-sm text-emerald-900 font-medium">Padrão ATS Otimizado</div>
                    <div className="mt-1.5 flex items-baseline gap-2">
                      <span className="text-3xl font-extrabold text-emerald-600">
                        {result.atsScoreAfter}%
                      </span>
                      <span className="text-xs text-emerald-700 font-semibold">Alta leitura</span>
                    </div>
                    <div className="w-full bg-emerald-200/70 h-2 rounded-full mt-3 overflow-hidden">
                      <div
                        className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                        style={{ width: `${result.atsScoreAfter}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Palavras-chave incluídas */}
                {result.matchedKeywords?.length > 0 && (
                  <div>
                    <div className="text-sm font-semibold text-slate-700 mb-2.5">
                      Palavras-chave incluídas ({result.matchedKeywords.length}):
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {result.matchedKeywords.map((kw, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-sm font-medium bg-emerald-50 text-emerald-800 border border-emerald-200/80"
                        >
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Lacunas / Palavras-chave ausentes */}
                {result.missingKeywords?.length > 0 && (
                  <div className="pt-3 border-t border-slate-100">
                    <div className="text-sm font-semibold text-amber-800 mb-2 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      Lacunas sugeridas para avaliar ({result.missingKeywords.length}):
                    </div>
                    <p className="text-xs text-slate-500 mb-2.5">
                      Termos relevantes da vaga/mercado ausentes no texto original (adicione se tiver domínio):
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {result.missingKeywords.map((kw, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/80"
                        >
                          + {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Ajustes estruturais realizados */}
                {result.improvements?.length > 0 && (
                  <div className="pt-4 border-t border-slate-100">
                    <div className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                      <Award className="w-4 h-4 text-indigo-600" />
                      Ajustes Estruturais Realizados:
                    </div>
                    <ul className="space-y-2.5">
                      {result.improvements.map((tip, idx) => (
                        <li
                          key={idx}
                          className="text-sm text-slate-700 flex items-start gap-2.5 leading-relaxed"
                        >
                          <span className="w-2 h-2 rounded-full bg-indigo-500 mt-2 shrink-0" />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* COLUNA DIREITA: Folha A4, Carta/LinkedIn e Edição */}
          <div className="lg:col-span-7 space-y-4">
            {!result ? (
              isOptimizing ? (
                <div className="bg-white rounded-2xl border border-indigo-200 shadow-sm min-h-[560px] flex flex-col justify-between p-8 print:hidden">
                  <div className="space-y-5">
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shadow-indigo-200 shrink-0">
                        <RefreshCw className="w-6 h-6 animate-spin" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">
                          {language === 'en-US'
                            ? 'Generating your ATS-optimized resume...'
                            : 'Gerando seu currículo otimizado com IA...'}
                        </h3>
                        <p className="text-sm text-slate-500">
                          Aguarde alguns segundos enquanto estruturamos cada seção
                        </p>
                      </div>
                    </div>

                    {/* Barra de progresso principal */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                        <span>Progresso da geração</span>
                        <span className="text-indigo-600 tabular-nums">
                          {Math.round(progress)}%
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 rounded-full transition-all duration-300 ease-out"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    {/* Checklist dinâmico de etapas */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      {progressSteps.map((stepLabel, idx) => {
                        const isDone = idx < currentStepIndex;
                        const isCurrent = idx === currentStepIndex;
                        return (
                          <div
                            key={idx}
                            className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs font-medium transition-colors ${
                              isDone
                                ? 'bg-emerald-50/70 border-emerald-200/80 text-emerald-900'
                                : isCurrent
                                  ? 'bg-indigo-50/80 border-indigo-200 text-indigo-950'
                                  : 'bg-slate-50/70 border-slate-200/60 text-slate-400'
                            }`}
                          >
                            {isDone ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            ) : isCurrent ? (
                              <RefreshCw className="w-4 h-4 text-indigo-600 animate-spin shrink-0 mt-0.5" />
                            ) : (
                              <span className="w-4 h-4 rounded-full border border-slate-300 shrink-0 mt-0.5" />
                            )}
                            <span className="leading-snug">{stepLabel}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Skeleton visual da Folha A4 */}
                  <div className="mt-6 p-6 rounded-xl border border-slate-200/80 bg-slate-50/60 space-y-4 animate-pulse">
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
              ) : (
                <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 min-h-[560px] flex flex-col items-center justify-center p-8 text-center print:hidden">
                  <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                    <FileText className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-800">
                    Seu currículo otimizado aparecerá aqui
                  </h3>
                  <p className="text-base text-slate-500 max-w-md mt-2 leading-relaxed">
                    Cole seu currículo ou importe um PDF ao lado e clique em{' '}
                    <strong className="text-slate-700">Otimizar Currículo com IA</strong> para gerar
                    sua folha A4 (PDF/DOCX), carta de apresentação e perfil LinkedIn.
                  </p>
                </div>
              )
            ) : (
              <>
                {/* Barra de Ferramentas e Abas */}
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-3.5 flex flex-wrap items-center justify-between gap-3 print:hidden">
                  <div className="flex flex-wrap items-center bg-slate-100 p-1 rounded-xl gap-1">
                    <button
                      onClick={() => setActiveTab('preview')}
                      className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                        activeTab === 'preview'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Eye className="w-4 h-4 text-indigo-600" />
                      Folha A4
                    </button>
                    <button
                      onClick={() => setActiveTab('kit')}
                      className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                        activeTab === 'kit'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Mail className="w-4 h-4 text-indigo-600" />
                      Carta & LinkedIn
                    </button>
                    <button
                      onClick={() => setActiveTab('edit')}
                      className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                        activeTab === 'edit'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Edit3 className="w-4 h-4 text-indigo-600" />
                      Editar Campos
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={handleCopyPlainText}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
                    >
                      {copiedItem === 'plain' ? (
                        <Check className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Copy className="w-4 h-4 text-slate-500" />
                      )}
                      <span>{copiedItem === 'plain' ? 'Copiado!' : 'Texto'}</span>
                    </button>

                    <button
                      onClick={handleExportDocx}
                      disabled={isExportingDocx}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition-colors cursor-pointer"
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      <span>{isExportingDocx ? 'Gerando...' : 'Baixar .DOCX'}</span>
                    </button>

                    <button
                      onClick={handlePrintPDF}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-slate-900 hover:bg-slate-800 text-white shadow-sm transition-colors cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Baixar PDF</span>
                    </button>
                  </div>
                </div>

                {/* ABA 1: VISUALIZAÇÃO FOLHA A4 */}
                {activeTab === 'preview' && (
                  <div className="relative bg-slate-200/60 p-3 sm:p-6 rounded-2xl border border-slate-200/80 overflow-x-auto print:overflow-visible print:bg-white print:p-0 print:border-none">
                    {isOptimizing && (
                      <div className="absolute inset-0 z-10 bg-white/85 backdrop-blur-xs rounded-2xl flex flex-col items-center justify-center p-6 text-center gap-3 print:hidden">
                        <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin" />
                        <p className="text-base font-bold text-slate-900">
                          {language === 'en-US'
                            ? 'Traduzindo todo o currículo para Inglês (EN-US)...'
                            : 'Atualizando currículo otimizado...'}
                        </p>
                        <p className="text-xs font-medium text-slate-600 max-w-sm">
                          {progressSteps[currentStepIndex]}
                        </p>
                        <div className="w-full max-w-xs h-2 bg-slate-200 rounded-full overflow-hidden mt-1">
                          <div
                            className="h-full bg-indigo-600 rounded-full transition-all duration-300 ease-out"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <div
                      id="ats-printable-resume"
                      className="bg-white max-w-[794px] mx-auto shadow-md border border-slate-200 p-8 sm:p-11 text-slate-900"
                      style={{
                        fontFamily: 'Arial, Helvetica, sans-serif',
                        letterSpacing: 'normal',
                      }}
                    >
                      {/* Cabeçalho do Candidato */}
                      <header className="border-b-2 border-slate-900 pb-3.5 mb-5">
                        <h1 className="text-2xl font-bold text-slate-950 uppercase">
                          {result.optimizedResume.fullName}
                        </h1>
                        <p className="text-base font-semibold text-slate-700 mt-1">
                          {result.optimizedResume.title}
                        </p>
                        <p className="text-sm text-slate-600 mt-1.5">
                          {result.optimizedResume.contact}
                        </p>
                      </header>

                      {/* Resumo Profissional */}
                      {result.optimizedResume.summary && (
                        <section className="mb-5">
                          <h2 className="text-sm font-bold uppercase text-slate-950 border-b border-slate-300 pb-1 mb-2.5">
                            {language === 'en-US'
                              ? 'Professional Summary'
                              : 'Resumo Profissional'}
                          </h2>
                          <p className="text-[14px] leading-relaxed text-slate-800">
                            {result.optimizedResume.summary}
                          </p>
                        </section>
                      )}

                      {/* Experiência Profissional */}
                      {result.optimizedResume.experience?.length > 0 && (
                        <section className="mb-5">
                          <h2 className="text-sm font-bold uppercase text-slate-950 border-b border-slate-300 pb-1 mb-3">
                            {language === 'en-US'
                              ? 'Work Experience'
                              : 'Experiência Profissional'}
                          </h2>
                          <div className="space-y-4">
                            {result.optimizedResume.experience.map((exp, index) => (
                              <div key={index} className="print-avoid-break">
                                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between">
                                  <h3 className="text-[15px] font-bold text-slate-950">
                                    {exp.role}{' '}
                                    <span className="font-normal text-slate-700">
                                      | {exp.company}
                                    </span>
                                  </h3>
                                  <span className="text-sm font-semibold text-slate-600">
                                    {exp.period}
                                  </span>
                                </div>
                                <ul className="list-disc pl-5 mt-1.5 space-y-1.5">
                                  {exp.bullets.map((bullet, bIdx) => (
                                    <li
                                      key={bIdx}
                                      className="text-[14px] leading-snug text-slate-800"
                                    >
                                      {bullet}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ))}
                          </div>
                        </section>
                      )}

                      {/* Projetos Relevantes */}
                      {result.optimizedResume.projects &&
                        result.optimizedResume.projects.length > 0 && (
                          <section className="mb-5">
                            <h2 className="text-sm font-bold uppercase text-slate-950 border-b border-slate-300 pb-1 mb-3">
                              {language === 'en-US' ? 'Key Projects' : 'Projetos Relevantes'}
                            </h2>
                            <div className="space-y-3">
                              {result.optimizedResume.projects.map((proj, index) => (
                                <div key={index} className="print-avoid-break">
                                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                                    <h3 className="text-[14px] font-bold text-slate-950">
                                      {proj.name}{' '}
                                      <span className="font-normal text-slate-700">
                                        — {proj.stack}
                                      </span>
                                    </h3>
                                    {proj.url && (
                                      <span className="text-xs font-medium text-indigo-700">
                                        {proj.url}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[14px] leading-snug text-slate-800 mt-1">
                                    {proj.description}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </section>
                        )}

                      {/* Formação Acadêmica */}
                      {result.optimizedResume.education?.length > 0 && (
                        <section className="mb-5">
                          <h2 className="text-sm font-bold uppercase text-slate-950 border-b border-slate-300 pb-1 mb-2.5">
                            {language === 'en-US' ? 'Education' : 'Formação Acadêmica'}
                          </h2>
                          <div className="space-y-2">
                            {result.optimizedResume.education.map((edu, index) => (
                              <div
                                key={index}
                                className="print-avoid-break flex flex-col sm:flex-row sm:items-baseline justify-between"
                              >
                                <div>
                                  <span className="text-[14px] font-bold text-slate-900">
                                    {edu.degree}
                                  </span>
                                  <span className="text-[14px] text-slate-700">
                                    {' '}
                                    — {edu.institution}
                                  </span>
                                </div>
                                <span className="text-sm text-slate-600">{edu.year}</span>
                              </div>
                            ))}
                          </div>
                        </section>
                      )}

                      {/* Competências Técnicas */}
                      {result.optimizedResume.skills?.length > 0 && (
                        <section className="mb-5">
                          <h2 className="text-sm font-bold uppercase text-slate-950 border-b border-slate-300 pb-1 mb-2.5">
                            {language === 'en-US'
                              ? 'Technical Skills & Tools'
                              : 'Competências Técnicas & Ferramentas'}
                          </h2>
                          <p className="text-[14px] leading-relaxed text-slate-800">
                            {result.optimizedResume.skills.join(' • ')}
                          </p>
                        </section>
                      )}

                      {/* Certificações */}
                      {result.optimizedResume.certifications &&
                        result.optimizedResume.certifications.length > 0 && (
                          <section>
                            <h2 className="text-sm font-bold uppercase text-slate-950 border-b border-slate-300 pb-1 mb-2.5">
                              {language === 'en-US'
                                ? 'Certifications'
                                : 'Certificações e Cursos'}
                            </h2>
                            <ul className="list-disc pl-5 text-[14px] text-slate-800 space-y-1">
                              {result.optimizedResume.certifications.map((cert, idx) => (
                                <li key={idx}>{cert}</li>
                              ))}
                            </ul>
                          </section>
                        )}
                    </div>
                  </div>
                )}

                {/* ABA 2: CARTA DE APRESENTAÇÃO & LINKEDIN */}
                {activeTab === 'kit' && (
                  <div className="space-y-5 print:hidden">
                    {/* Headline LinkedIn */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                          <LinkedInIcon className="w-5 h-5 text-sky-600" />
                          Título do LinkedIn (Headline)
                        </h3>
                        <button
                          onClick={() =>
                            copyWithFeedback(
                              result.linkedinHeadline || result.optimizedResume.title,
                              'headline',
                              'Headline do LinkedIn'
                            )
                          }
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                        >
                          {copiedItem === 'headline' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedItem === 'headline' ? 'Copiado!' : 'Copiar'}</span>
                        </button>
                      </div>
                      <p className="text-sm text-slate-800 bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 font-medium">
                        {result.linkedinHeadline || result.optimizedResume.title}
                      </p>
                    </div>

                    {/* Resumo Sobre LinkedIn */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                          <LinkedInIcon className="w-5 h-5 text-sky-600" />
                          Seção &ldquo;Sobre&rdquo; do LinkedIn
                        </h3>
                        <button
                          onClick={() =>
                            copyWithFeedback(
                              result.linkedinAbout || result.optimizedResume.summary,
                              'about',
                              'Resumo do LinkedIn'
                            )
                          }
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                        >
                          {copiedItem === 'about' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedItem === 'about' ? 'Copiado!' : 'Copiar'}</span>
                        </button>
                      </div>
                      <div className="text-sm text-slate-800 bg-slate-50 p-4 rounded-xl border border-slate-200/80 whitespace-pre-line leading-relaxed">
                        {result.linkedinAbout || result.optimizedResume.summary}
                      </div>
                    </div>

                    {/* Carta de Apresentação */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                          <Mail className="w-5 h-5 text-indigo-600" />
                          Carta de Apresentação / Mensagem ao Recrutador
                        </h3>
                        <button
                          onClick={() =>
                            copyWithFeedback(
                              result.coverLetter || '',
                              'cover',
                              'Carta de apresentação'
                            )
                          }
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 cursor-pointer"
                        >
                          {copiedItem === 'cover' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedItem === 'cover' ? 'Copiado!' : 'Copiar Carta'}</span>
                        </button>
                      </div>
                      <div className="text-sm text-slate-800 bg-slate-50 p-4 rounded-xl border border-slate-200/80 whitespace-pre-line leading-relaxed">
                        {result.coverLetter ||
                          'Clique em Otimizar Currículo com IA para gerar uma carta de apresentação personalizada.'}
                      </div>
                    </div>
                  </div>
                )}

                {/* ABA 3: EDIÇÃO COMPLETA (CABEÇALHO, BULLETS E PROJETOS) */}
                {activeTab === 'edit' && (
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-sm print:hidden">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <h3 className="text-base font-bold text-slate-900">
                        Ajuste Fino do Currículo Otimizado
                      </h3>
                      <button
                        onClick={() => setActiveTab('preview')}
                        className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                      >
                        Ver Folha A4 →
                      </button>
                    </div>

                    {/* Dados Principais */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                          Nome Completo
                        </label>
                        <input
                          type="text"
                          value={result.optimizedResume.fullName}
                          onChange={(e) => updateResumeField('fullName', e.target.value)}
                          className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                          Título Profissional
                        </label>
                        <input
                          type="text"
                          value={result.optimizedResume.title}
                          onChange={(e) => updateResumeField('title', e.target.value)}
                          className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                        Informações de Contato
                      </label>
                      <input
                        type="text"
                        value={result.optimizedResume.contact}
                        onChange={(e) => updateResumeField('contact', e.target.value)}
                        className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                        Resumo Profissional
                      </label>
                      <textarea
                        rows={4}
                        value={result.optimizedResume.summary}
                        onChange={(e) => updateResumeField('summary', e.target.value)}
                        className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                        Competências (separadas por vírgula)
                      </label>
                      <input
                        type="text"
                        value={result.optimizedResume.skills.join(', ')}
                        onChange={(e) =>
                          updateResumeField(
                            'skills',
                            e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean)
                          )
                        }
                        className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200"
                      />
                    </div>

                    {/* Edição de Experiências e Bullets */}
                    <div className="pt-4 border-t border-slate-200 space-y-4">
                      <h4 className="text-sm font-bold text-slate-900">
                        Experiências e Tópicos (1 tópico por linha)
                      </h4>
                      {result.optimizedResume.experience.map((exp, idx) => (
                        <div
                          key={idx}
                          className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <input
                              type="text"
                              value={exp.role}
                              placeholder="Cargo"
                              onChange={(e) =>
                                updateExperienceItem(idx, { ...exp, role: e.target.value })
                              }
                              className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 bg-white font-semibold"
                            />
                            <input
                              type="text"
                              value={exp.company}
                              placeholder="Empresa"
                              onChange={(e) =>
                                updateExperienceItem(idx, { ...exp, company: e.target.value })
                              }
                              className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 bg-white"
                            />
                            <input
                              type="text"
                              value={exp.period}
                              placeholder="Período"
                              onChange={(e) =>
                                updateExperienceItem(idx, { ...exp, period: e.target.value })
                              }
                              className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 bg-white"
                            />
                          </div>
                          <textarea
                            rows={3}
                            value={exp.bullets.join('\n')}
                            onChange={(e) =>
                              updateExperienceItem(idx, {
                                ...exp,
                                bullets: e.target.value
                                  .split('\n')
                                  .map((line) => line.replace(/^[•\-]\s*/, '').trim())
                                  .filter(Boolean),
                              })
                            }
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white leading-relaxed"
                          />
                        </div>
                      ))}
                    </div>

                    {/* Edição de Projetos */}
                    <div className="pt-4 border-t border-slate-200 space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                          <FolderGit2 className="w-4 h-4 text-indigo-600" />
                          Projetos Relevantes
                        </h4>
                        <button
                          onClick={addNewProject}
                          className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Adicionar Projeto
                        </button>
                      </div>

                      {(result.optimizedResume.projects || []).map((proj, idx) => (
                        <div
                          key={idx}
                          className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <input
                              type="text"
                              value={proj.name}
                              placeholder="Nome do projeto"
                              onChange={(e) =>
                                updateProjectItem(idx, { ...proj, name: e.target.value })
                              }
                              className="flex-1 px-3 py-1.5 text-sm rounded-lg border border-slate-200 bg-white font-semibold"
                            />
                            <button
                              onClick={() => removeProject(idx)}
                              title="Remover projeto"
                              className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <input
                              type="text"
                              value={proj.stack}
                              placeholder="Tecnologias (ex: Next.js, Node.js, AWS)"
                              onChange={(e) =>
                                updateProjectItem(idx, { ...proj, stack: e.target.value })
                              }
                              className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 bg-white"
                            />
                            <input
                              type="text"
                              value={proj.url || ''}
                              placeholder="Link (ex: github.com/...)"
                              onChange={(e) =>
                                updateProjectItem(idx, { ...proj, url: e.target.value })
                              }
                              className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 bg-white"
                            />
                          </div>
                          <textarea
                            rows={2}
                            value={proj.description}
                            placeholder="Descrição objetiva e impacto do projeto..."
                            onChange={(e) =>
                              updateProjectItem(idx, { ...proj, description: e.target.value })
                            }
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}