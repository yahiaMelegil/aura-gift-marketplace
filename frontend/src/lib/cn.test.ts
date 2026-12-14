import { describe, expect, it } from 'vitest'
import { cn } from './cn'

describe('cn', () => {
  it('joins only the truthy class names', () => {
    expect(cn('a', false, undefined, null, '', 'b')).toBe('a b')
  })
})
