export const LANGS = ['ar', 'en'] as const

export type Lang = (typeof LANGS)[number]

export const DEFAULT_LANG: Lang = 'ar'

export const DIRECTIONS: Record<Lang, 'rtl' | 'ltr'> = { ar: 'rtl', en: 'ltr' }

export function isLang(value: unknown): value is Lang {
  return LANGS.includes(value as Lang)
}
