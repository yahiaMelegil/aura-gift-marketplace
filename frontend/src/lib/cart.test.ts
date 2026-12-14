import { beforeEach, describe, expect, it } from 'vitest'
import { CART_KEY, addToCart, cartCount, loadCart } from './cart'

const box = { id: 'a', name: { ar: 'أ', en: 'A' }, price: 10 }

beforeEach(() => localStorage.clear())

describe('cart storage', () => {
  it('adds a line and then raises its quantity', () => {
    addToCart(box)
    addToCart(box)

    expect(loadCart()).toEqual([{ ...box, qty: 2 }])
    expect(cartCount()).toBe(2)
  })

  it('never overwrites damaged data', () => {
    localStorage.setItem(CART_KEY, 'not json')

    expect(() => addToCart(box)).toThrow()
    expect(localStorage.getItem(CART_KEY)).toBe('not json')
    expect(cartCount()).toBe(0)
  })
})
