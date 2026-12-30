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

/** The shop's own calendar, wherever the reader is. */
export const SHOP_TIME_ZONE = 'Asia/Hebron'

function dateFormat(lang: Lang, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(LOCALE[lang], { ...options, numberingSystem: 'latn' })
}

/** A moment (ISO 8601) as the date and time in Hebron. */
export function formatDateTime(iso: string, lang: Lang) {
  return dateFormat(lang, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: SHOP_TIME_ZONE,
  }).format(new Date(iso))
}

/** A day with no time (YYYY-MM-DD): read and written in the same zone, so it cannot slip to its neighbour. */
export function formatDay(day: string, lang: Lang) {
  return dateFormat(lang, { dateStyle: 'full', timeZone: 'UTC' }).format(
    new Date(`${day}T00:00:00Z`),
  )
}
