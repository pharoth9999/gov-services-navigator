import { createI18n } from 'vue-i18n'
import en from './locales/en.json'
import km from './locales/km.json'

// Every user-visible string goes through t('...'). Add each key to BOTH
// en.json and km.json; locales.spec.ts fails if keys or {placeholders} differ.
// Khmer is the default language; English is the fallback for any missing key.
// Khmer strings are drafts pending review by a Khmer speaker.
// Data labels (khans, home types, services, topics, notice) come from the API.
export type MessageSchema = typeof en

export const i18n = createI18n<[MessageSchema], 'en' | 'km'>({
  legacy: false,
  locale: 'km',
  fallbackLocale: 'en',
  messages: { en, km },
})
