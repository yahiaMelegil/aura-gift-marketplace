import { describe, expect, it } from 'vitest'
import { formatShekels, parseShekels } from './money'

describe('money', () => {
  it.each([
    ['25', 2500],
    ['0.29', 29],
    ['19.9', 1990],
    ['500.', 50_000],
    ['٢٥٫٥', 2550],
    [' 0 ', 0],
  ])('reads %s as agorot', (text, agorot) => {
    expect(parseShekels(text)).toBe(agorot)
  })

  it.each(['', '-1', '1.234', '1,5', 'abc', '12345678'])('refuses %s', (text) => {
    expect(parseShekels(text)).toBeNaN()
  })

  it('writes agorot back as shekels', () => {
    expect([2500, 2550, 5, Number.NaN].map(formatShekels)).toEqual(['25', '25.50', '0.05', ''])
  })
})
