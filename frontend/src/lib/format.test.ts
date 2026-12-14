import { describe, expect, it } from 'vitest'
import { formatMoney, formatNumber, formatYear } from './format'

describe.each(['ar', 'en'] as const)('number formatting (%s)', (lang) => {
  it('uses Latin digits everywhere', () => {
    expect(formatNumber(25, lang)).toBe('25')
    expect(formatNumber(1, lang, 2)).toBe('01')
    expect(formatYear(2026, lang)).toBe('2026')
  })

  it('formats prices in shekels', () => {
    const price = formatMoney(1485, lang)

    expect(price).toContain('₪')
    expect(price).toMatch(/1.485/)
    expect(price).not.toMatch(/[٠-٩]/)
  })
})
