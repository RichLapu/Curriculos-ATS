import { useState } from 'react';
import { Bookmark, FileText, Trash2, X } from 'lucide-react';
import type { Language } from '@/lib/resume-types';
import { MAX_PROFILES, type SavedProfile } from '@/lib/storage';

interface AppHeaderProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  isOptimizing: boolean;
  canSaveProfile: boolean;
  profiles: SavedProfile[];
  onSaveProfile: (name: string) => boolean;
  onLoadProfile: (profile: SavedProfile) => void;
  onDeleteProfile: (id: string) => void;
  onReset: () => void;
}

const LANGUAGES: { value: Language; label: string }[] = [
  { value: 'pt-BR', label: 'PT-BR' },
  { value: 'en-US', label: 'EN-US' },
];

export function AppHeader({
  language,
  onLanguageChange,
  isOptimizing,
  canSaveProfile,
  profiles,
  onSaveProfile,
  onLoadProfile,
  onDeleteProfile,
  onReset,
}: AppHeaderProps) {
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [profileName, setProfileName] = useState('');

  const submitProfile = () => {
    if (onSaveProfile(profileName)) {
      setProfileName('');
      setShowSaveForm(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200 print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-sm shadow-indigo-200">
            <FileText className="w-5 h-5" aria-hidden="true" />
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
          <button
            type="button"
            onClick={() => setShowSaveForm((v) => !v)}
            disabled={!canSaveProfile}
            aria-expanded={showSaveForm}
            aria-label={`Salvar perfil (${profiles.length} de ${MAX_PROFILES})`}
            title="Salvar até 3 perfis de currículo no navegador"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 transition-colors cursor-pointer"
          >
            <Bookmark className="w-4 h-4 text-indigo-600" aria-hidden="true" />
            <span className="hidden sm:inline">
              Salvar Perfil ({profiles.length}/{MAX_PROFILES})
            </span>
          </button>

          <div
            role="group"
            aria-label="Idioma do currículo gerado"
            className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-sm font-semibold"
          >
            {LANGUAGES.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                onClick={() => onLanguageChange(value)}
                disabled={isOptimizing}
                aria-pressed={language === value}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer disabled:cursor-wait ${
                  language === value
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onReset}
            aria-label="Limpar rascunho atual"
            title="Limpar rascunho atual"
            className="p-2.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-xl border border-transparent hover:border-red-100 transition-colors cursor-pointer"
          >
            <Trash2 className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {(showSaveForm || profiles.length > 0) && (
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
                      type="button"
                      onClick={() => onLoadProfile(prof)}
                      title={`Atualizado em ${prof.updatedAt}`}
                      className="hover:text-indigo-600 font-semibold cursor-pointer"
                    >
                      {prof.name}
                    </button>
                    <span className="text-[10px] text-slate-400">({prof.language})</span>
                    <button
                      type="button"
                      onClick={() => onDeleteProfile(prof.id)}
                      aria-label={`Excluir perfil ${prof.name}`}
                      title="Excluir perfil"
                      className="text-slate-400 hover:text-red-500 ml-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {showSaveForm && (
              <form
                className="flex items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  submitProfile();
                }}
              >
                <label htmlFor="profile-name" className="sr-only">
                  Nome do perfil
                </label>
                <input
                  id="profile-name"
                  type="text"
                  autoFocus
                  maxLength={40}
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  placeholder="Ex: Full-Stack Senior"
                  className="px-3 py-1 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Confirmar
                </button>
                <button
                  type="button"
                  onClick={() => setShowSaveForm(false)}
                  className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Cancelar
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
