'use client';

/**
 * Lightweight i18n: a React context holding the active language ('en' | 'ta')
 * and a `t(key)` lookup into the flat dictionaries. The choice is persisted
 * in localStorage and reflected on <html lang>.
 */
import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { en, type DictKey, type Dictionary } from '@/lib/dictionaries/en';
import { ta } from '@/lib/dictionaries/ta';

export type Language = 'en' | 'ta';

const STORAGE_KEY = 'jothidam-lang';
const DICTIONARIES: Record<Language, Dictionary> = { en, ta };

export interface I18nContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: DictKey) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function readStoredLanguage(): Language | null {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored === 'en' || stored === 'ta' ? stored : null;
  } catch {
    return null;
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  // Server render and first client render agree on 'ta' (the default),
  // then the stored preference is applied after mount to avoid hydration drift.
  const [lang, setLangState] = useState<Language>('ta');

  useEffect(() => {
    const stored = readStoredLanguage();
    if (stored !== null) setLangState(stored);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage unavailable (private mode) — preference lives for the session.
    }
  }, []);

  const t = useCallback(
    (key: DictKey): string => DICTIONARIES[lang][key] ?? en[key] ?? key,
    [lang],
  );

  const value = useMemo<I18nContextValue>(() => ({ lang, setLang, t }), [lang, setLang, t]);

  return createElement(I18nContext.Provider, { value }, children);
}

export function useLanguage(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (ctx === null) {
    throw new Error('useLanguage must be used within a <LanguageProvider>');
  }
  return ctx;
}

export type { DictKey };
