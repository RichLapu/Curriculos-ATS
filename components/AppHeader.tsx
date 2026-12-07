import { useState } from 'react';
import { Bookmark, FileText, Moon, Sun, Trash2, X } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { useI18n } from '@/lib/i18n/context';
import type { UiLocale } from '@/lib/i18n/messages';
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

const RESUME_LANGUAGES: { value: Language; label: string }[] = [
  { value: 'pt-BR', label: 'PT-BR' },
  { value: 'en-US', label: 'EN-US' },
];

const UI_LOCALES: { value: UiLocale; label: string }[] = [
  { value: 'pt', label: 'PT' },
  { value: 'en', label: 'EN' },
];

function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled,
  prefix,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  disabled?: boolean;
  prefix?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      title={label}
      className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-sm font-semibold"
    >
      {prefix && (
        <span className="hidden lg:inline px-2 text-xs font-medium text-slate-500" aria-hidden="true">
          {prefix}
        </span>
      )}
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          disabled={disabled}
          aria-pressed={value === opt.value}
          className={`px-2.5 sm:px-3 py-1.5 rounded-lg transition-all cursor-pointer disabled:cursor-wait ${
            value === opt.value ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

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
  const { m, locale, setLocale } = useI18n();
  const { theme, toggle } = useTheme();
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [profileName, setProfileName] = useState('');

  const submitProfile = () => {
    if (onSaveProfile(profileName)) {
      setProfileName('');
      setShowSaveForm(false);
    }
  };

  const iconButton =
    'p-2.5 text-slate-500 rounded-xl border border-transparent transition-colors cursor-pointer';

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200 print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-16 py-2 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-sm shadow-indigo-200">
            <FileText className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <span className="font-bold text-xl tracking-tight text-slate-900">
              ATS<span className="text-indigo-600">Boost</span> AI
            </span>
            <span className="hidden xl:inline-block ml-3 text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
              {m.appTagline}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSaveForm((v) => !v)}
            disabled={!canSaveProfile}
            aria-expanded={showSaveForm}
            aria-label={m.header.saveProfileAria(profiles.length, MAX_PROFILES)}
            title={m.header.saveProfileTitle}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 transition-colors cursor-pointer"
          >
            <Bookmark className="w-4 h-4 text-indigo-600" aria-hidden="true" />
            <span className="hidden md:inline">
              {m.header.saveProfile} ({profiles.length}/{MAX_PROFILES})
            </span>
          </button>

          <Segmented
            label={m.header.resumeLanguage}
            prefix={m.header.resumeLanguageShort}
            options={RESUME_LANGUAGES}
            value={language}
            onChange={onLanguageChange}
            disabled={isOptimizing}
          />

          <Segmented label={m.header.uiLanguage} options={UI_LOCALES} value={locale} onChange={setLocale} />

          <button
            type="button"
            onClick={toggle}
            aria-label={theme === 'dark' ? m.header.themeToLight : m.header.themeToDark}
            title={theme === 'dark' ? m.header.themeToLight : m.header.themeToDark}
            className={`${iconButton} hover:text-indigo-600 hover:bg-indigo-50`}
          >
            {theme === 'dark' ? (
              <Sun className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Moon className="w-5 h-5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onReset}
            aria-label={m.header.reset}
            title={m.header.reset}
            className={`${iconButton} hover:text-red-600 hover:bg-red-50 hover:border-red-100`}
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
                {m.header.savedProfiles}
              </span>
              {profiles.length === 0 ? (
                <span className="text-xs text-slate-400">{m.header.noProfiles}</span>
              ) : (
                profiles.map((prof) => (
                  <div
                    key={prof.id}
                    className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-700 shadow-2xs"
                  >
                    <button
                      type="button"
                      onClick={() => onLoadProfile(prof)}
                      title={m.header.updatedAt(prof.updatedAt)}
                      className="hover:text-indigo-600 font-semibold cursor-pointer"
                    >
                      {prof.name}
                    </button>
                    <span className="text-[10px] text-slate-400">({prof.language})</span>
                    <button
                      type="button"
                      onClick={() => onDeleteProfile(prof.id)}
                      aria-label={m.header.deleteProfile(prof.name)}
                      title={m.header.deleteProfile(prof.name)}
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
                  {m.header.profileName}
                </label>
                <input
                  id="profile-name"
                  type="text"
                  autoFocus
                  maxLength={40}
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  placeholder={m.header.profilePlaceholder}
                  className="px-3 py-1 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                >
                  {m.header.confirm}
                </button>
                <button
                  type="button"
                  onClick={() => setShowSaveForm(false)}
                  className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  {m.header.cancel}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
