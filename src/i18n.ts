import en from './locales/en.json';
import yo from './locales/yo.json';
import ha from './locales/ha.json';
import ig from './locales/ig.json';

export type Language = 'EN' | 'YO' | 'HA' | 'IG';
export type TranslationKey = keyof typeof en;
export interface LocalizedMessage {
  key: TranslationKey;
  params: Record<string, string>;
}
export const languageTags: Record<Language, string> = { EN: 'en', YO: 'yo', HA: 'ha', IG: 'ig' };
const translations: Record<Language, Record<TranslationKey, string>> = { EN: en, YO: yo, HA: ha, IG: ig };

// Keep keys and values in conversation state so switching languages also updates history.
export function message(key: TranslationKey, params: Record<string, string> = {}): LocalizedMessage {
  return { key, params };
}

export function translate(language: Language, text: string | LocalizedMessage): string {
  if (typeof text === 'string') return text; // Preserve the user's own words.
  return translations[language][text.key].replace(/\{(\w+)\}/g, (token, key: string) => text.params[key] ?? token);
}
