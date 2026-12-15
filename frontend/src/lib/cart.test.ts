import { beforeEach, describe, expect, it } from 'vitest'
import {
  CART_KEY,
  addToCart,
  cartCount,
  cartSubtotal,
  loadCart,
  removeCartLine,
  setCartQty,
  shippingFor,
} from './cart'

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

describe('cart changes', () => {
  it('sets a quantity, rejects bad ones and removes a line', () => {
    addToCart(box)
    addToCart({ ...box, id: 'b' })

    setCartQty('a', 5)
    expect(loadCart()[0].qty).toBe(5)
    expect(() => setCartQty('a', 0)).toThrow()
    expect(() => setCartQty('a', 100)).toThrow()

    removeCartLine('a')
    expect(loadCart().map((line) => line.id)).toEqual(['b'])
  })
})

describe('shipping', () => {
  it('charges 25 below 500 and is free from 500', () => {
    expect(cartSubtotal([{ ...box, qty: 3 }])).toBe(30)
    expect(shippingFor(0)).toBe(0)
    expect(shippingFor(499.99)).toBe(25)
    expect(shippingFor(500)).toBe(0)
  })
})
