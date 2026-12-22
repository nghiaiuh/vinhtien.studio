import { en } from './locales/en';
import { vi } from './locales/vi';
import type { Locale, Messages } from './types';

export {
  DEFAULT_LOCALE,
  LOCALES,
  LOCALE_STORAGE_KEY,
  type AboutChapterMessage,
  type Locale,
  type Messages,
  type ObjectsCategoryKey,
  type ObjectsCategoryMessage,
} from './types';

const DICTIONARIES: Record<Locale, Messages> = {
  vi,
  en,
};

export function getMessages(locale: Locale): Messages {
  return DICTIONARIES[locale] ?? DICTIONARIES.vi;
}

export function isLocale(value: unknown): value is Locale {
  return value === 'vi' || value === 'en';
}
