import type { Lang } from '../i18n/config'

export type PluralForms = Record<'one' | 'two' | 'few' | 'many' | 'other', string>

/** Picks the form for a count with the language's own plural rules; `%s` becomes the number. */
export function plural(forms: PluralForms, count: number, formatted: string, lang: Lang) {
  const category = new Intl.PluralRules(lang === 'ar' ? 'ar' : 'en').select(count)
  const form = category === 'zero' ? 'other' : category
  return forms[form].replace('%s', formatted)
}
