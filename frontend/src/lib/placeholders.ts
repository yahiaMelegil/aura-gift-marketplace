/* The only thing the site fills into a text from the admin panel: the free delivery amount. */

export const FREE_DELIVERY = '{free_delivery}'

/** "500 ₪": Latin digits, no decimals for a whole amount, the same in both languages. */
export const formatAmount = (shekels: number) =>
  `${new Intl.NumberFormat('en', { maximumFractionDigits: 2 }).format(shekels)} ₪`

/** Every text of an answer with the amount filled in. What holds no placeholder is returned as it is. */
export function fillPlaceholders(value: unknown, shekels: number): unknown {
  if (typeof value === 'string')
    return value.includes(FREE_DELIVERY)
      ? value.replaceAll(FREE_DELIVERY, formatAmount(shekels))
      : value
  if (!value || typeof value !== 'object') return value
  let changed = false
  const entries = Object.entries(value).map(([key, item]) => {
    const filled = fillPlaceholders(item, shekels)
    changed ||= filled !== item
    return [key, filled] as const
  })
  if (!changed) return value
  return Array.isArray(value) ? entries.map(([, item]) => item) : Object.fromEntries(entries)
}
