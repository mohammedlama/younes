'use client';

import {
  createContext,
  startTransition,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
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

function persistLocaleCookie(locale: Locale) {
  document.cookie = `locale=${locale}; path=/; max-age=31536000; SameSite=Lax`;
}

export function LanguageProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    const hasCookie = document.cookie.split('; ').some((c) => c.startsWith('locale='));
    if (hasCookie) {
      localStorage.setItem('locale', initialLocale);
      return;
    }

    const saved = localStorage.getItem('locale');
    if (saved === 'en' || saved === 'ar') {
      persistLocaleCookie(saved);
      if (saved !== initialLocale) {
        setLocaleState(saved);
        document.documentElement.lang = saved;
        document.documentElement.dir = getDirection(saved);
      }
    }
  }, [initialLocale]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = getDirection(locale);
  }, [locale]);

  const setLocale = useCallback(
    (next: Locale) => {
      const normalized = normalizeLocale(next);
      if (normalized === locale) return;
      setLocaleState(normalized);
      localStorage.setItem('locale', normalized);
      persistLocaleCookie(normalized);
      document.documentElement.lang = normalized;
      document.documentElement.dir = getDirection(normalized);

      // Public pages hold both EN and AR views on the client for instant zero-lag switching;
      // only server-rendered Admin routes need an RSC refresh.
      if (pathname.startsWith('/admin')) {
        startTransition(() => {
          router.refresh();
        });
      }
    },
    [locale, pathname, router]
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
