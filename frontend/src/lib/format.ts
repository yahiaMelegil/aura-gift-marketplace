import type { Lang } from '../i18n/config'

export function formatMoney(amount: number, lang: Lang) {
  return new Intl.NumberFormat(lang === 'ar' ? 'ar-IL-u-nu-arab' : 'en-IL', {
    style: 'currency',
    currency: 'ILS',
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

export function formatNumber(value: number, lang: Lang, minimumIntegerDigits = 1) {
  return new Intl.NumberFormat(lang === 'ar' ? 'ar-SA-u-nu-arab' : 'en-US', {
    minimumIntegerDigits,
  }).format(value)
}
