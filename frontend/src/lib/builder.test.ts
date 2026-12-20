import { describe, expect, it } from 'vitest'
import { canOpenStep, emptyDraft, pieceOrder, reorder, trimToCapacity } from './builder'

describe('builder rules', () => {
  it('opens the card only for an exactly filled box', () => {
    const box = (tea: number) => ({ ...emptyDraft(), pkgId: 'plum-petite', quantities: { tea } })
    expect(canOpenStep(box(3), 2)).toBe(false)
    expect(canOpenStep(box(4), 2)).toBe(true)
    expect(canOpenStep(box(5), 2)).toBe(false)
  })

  it('remembers the order the pieces were added in', () => {
    let order = reorder([], 'tea', 2)
    order = reorder(order, 'oud', 1)
    order = reorder(order, 'tea', 1)
    expect(order).toEqual(['tea', 'tea', 'oud', 'tea'])
    expect(reorder(order, 'tea', -1)).toEqual(['tea', 'tea', 'oud'])
    expect(trimToCapacity(order, 3)).toEqual({
      order: ['tea', 'tea', 'oud'],
      quantities: { tea: 2, oud: 1 },
      removed: { tea: 1 },
    })
  })

  it('repairs a saved order that does not match the quantities', () => {
    expect(pieceOrder(undefined, { tea: 2 })).toEqual(['tea', 'tea'])
    expect(pieceOrder(['oud', 'tea', 'tea', 'tea'], { tea: 2 })).toEqual(['tea', 'tea'])
  })
})
