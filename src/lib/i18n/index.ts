import en from '@/messages/en.json';
import ar from '@/messages/ar.json';

export type Locale = 'en' | 'ar';
export type Dictionary = typeof en;

const DICTIONARIES: Record<Locale, Dictionary> = {
  en,
  ar,
};

export function normalizeLocale(value?: string | null): Locale {
  return value === 'ar' ? 'ar' : 'en';
}

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale] || en;
}

export function getDirection(locale: Locale): 'ltr' | 'rtl' {
  return locale === 'ar' ? 'rtl' : 'ltr';
}
