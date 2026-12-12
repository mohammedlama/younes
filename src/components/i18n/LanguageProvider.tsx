'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useRouter } from 'next/navigation';
import {
  getDictionary,
  getDirection,
  normalizeLocale,
  type Dictionary,
  type Locale,
} from '@/lib/i18n';

interface LanguageContextValue {
  locale: Locale;
  dir: 'ltr' | 'rtl';
  dict: Dictionary;
  setLocale: (nextLocale: Locale) => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    const saved = localStorage.getItem('locale');
    if (saved === 'en' || saved === 'ar') {
      if (saved !== locale) {
        setLocaleState(saved);
        document.cookie = `locale=${saved}; path=/; max-age=31536000; SameSite=Lax`;
        document.documentElement.lang = saved;
        document.documentElement.dir = getDirection(saved);
        router.refresh();
      }
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = getDirection(locale);
  }, [locale]);

  const setLocale = useCallback(
    (next: Locale) => {
      const normalized = normalizeLocale(next);
      setLocaleState(normalized);
      localStorage.setItem('locale', normalized);
      document.cookie = `locale=${normalized}; path=/; max-age=31536000; SameSite=Lax`;
      document.documentElement.lang = normalized;
      document.documentElement.dir = getDirection(normalized);
      router.refresh();
    },
    [router]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      locale,
      dir: getDirection(locale),
      dict: getDictionary(locale),
      setLocale,
    }),
    [locale, setLocale]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      locale: 'en' as Locale,
      dir: 'ltr' as const,
      dict: getDictionary('en'),
      setLocale: () => {},
    };
  }
  return ctx;
}
