import type { Lang } from '../i18n/config'

const LOCALE: Record<Lang, string> = { ar: 'ar-PS', en: 'en' }

/** The only place numbers are formatted. Digits are Latin (25) in both languages. */
function numberFormat(lang: Lang, options: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat(LOCALE[lang], { ...options, numberingSystem: 'latn' })
}

export function formatMoney(amount: number, lang: Lang) {
  return numberFormat(lang, {
    style: 'currency',
    currency: 'ILS',
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

export function formatNumber(value: number, lang: Lang, minimumIntegerDigits = 1) {
  return numberFormat(lang, { minimumIntegerDigits }).format(value)
}

export function formatYear(year: number, lang: Lang) {
  return numberFormat(lang, { useGrouping: false }).format(year)
}
