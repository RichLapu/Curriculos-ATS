'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { MESSAGES, type Messages, type UiLocale } from './messages';

const STORAGE_KEY = 'curriculos_ats_ui_locale';

interface I18nValue {
  locale: UiLocale;
  setLocale: (locale: UiLocale) => void;
  m: Messages;
}

const I18nContext = createContext<I18nValue | null>(null);

/** Idioma salvo pelo usuário ou, na primeira visita, o idioma do navegador. */
function detectLocale(): UiLocale {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'pt' || saved === 'en') return saved;
  } catch {
    // ignora
  }
  return navigator.language?.toLowerCase().startsWith('pt') ? 'pt' : 'en';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<UiLocale>(detectLocale);

  useEffect(() => {
    document.documentElement.lang = locale === 'en' ? 'en' : 'pt-BR';
    try {
      window.localStorage.setItem(STORAGE_KEY, locale);
    } catch {
      // ignora
    }
  }, [locale]);

  const value = useMemo(() => ({ locale, setLocale, m: MESSAGES[locale] }), [locale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n precisa estar dentro de <I18nProvider>');
  return ctx;
}
