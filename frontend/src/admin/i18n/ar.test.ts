import { describe, expect, it } from 'vitest'
import { ar } from './ar'

describe('the wait after too many tries', () => {
  it.each([
    [1, 'ثانية واحدة'],
    [2, 'ثانيتين'],
    [5, '5 ثوانٍ'],
    [10, '10 ثوانٍ'],
    [55, '55 ثانية'],
  ])('counts %i in Arabic', (seconds, words) => {
    expect(ar.login.tooMany(seconds)).toBe(`محاولات كثيرة. حاول مرة أخرى بعد ${words}.`)
  })
})
