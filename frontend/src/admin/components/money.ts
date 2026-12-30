/*
 * Money is typed in shekels and sent as integer agorot. The text is split, never multiplied as a fraction,
 * so 0.29 is 29 agorot and not 28.
 */
const ARABIC_DIGITS = /[٠-٩۰-۹]/g

/** Arabic keyboards type their own digits and decimal mark. */
export function latinDigits(text: string): string {
  return text
    .replace(ARABIC_DIGITS, (digit) => String(digit.charCodeAt(0) & 0xf))
    .replace(/٫/g, '.')
    .trim()
}

/** Agorot, or NaN when the text is not an amount with at most two decimals. */
export function parseShekels(text: string): number {
  const match = /^(\d{1,7})(?:\.(\d{0,2}))?$/.exec(latinDigits(text))
  if (!match) return Number.NaN
  return Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'))
}

export function formatShekels(agorot: number): string {
  if (!Number.isFinite(agorot)) return ''
  const whole = Math.floor(agorot / 100)
  const part = agorot % 100
  return part === 0 ? String(whole) : `${whole}.${String(part).padStart(2, '0')}`
}
