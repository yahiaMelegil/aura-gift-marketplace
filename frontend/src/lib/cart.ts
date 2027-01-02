/** Client-side cart kept in localStorage, compatible with the reference's aura.cart.v1 lines. */
import type { Bi } from '../data/catalog'

export type CartLine = {
  id: string
  name: Bi
  detail?: Bi
  price: number
  qty: number
  image?: string
  custom?: boolean
  configuration?: unknown
}

export const CART_KEY = 'aura.cart.v1'
export const CART_EVENT = 'aura-cart-change'
export const MAX_QTY = 99

const isBi = (value: unknown): value is Bi =>
  !!value &&
  typeof value === 'object' &&
  typeof (value as Bi).ar === 'string' &&
  typeof (value as Bi).en === 'string'

const isLine = (line: CartLine) =>
  !!line &&
  typeof line.id === 'string' &&
  isBi(line.name) &&
  Number.isFinite(line.price) &&
  line.price >= 0 &&
  Number.isInteger(line.qty) &&
  line.qty >= 1 &&
  line.qty <= MAX_QTY

/** Throws on damaged data so that it is never silently overwritten. */
export function loadCart(): CartLine[] {
  const raw = localStorage.getItem(CART_KEY)
  if (raw === null) return []
  const parsed: unknown = JSON.parse(raw)
  if (!Array.isArray(parsed) || !parsed.every(isLine)) throw new Error('cart')
  return parsed as CartLine[]
}

export function saveCart(lines: CartLine[]) {
  localStorage.setItem(CART_KEY, JSON.stringify(lines))
  window.dispatchEvent(new Event(CART_EVENT))
}

export function addToCart(line: Omit<CartLine, 'qty'>) {
  const lines = loadCart()
  const existing = lines.find((item) => item.id === line.id)
  if (existing && existing.qty >= MAX_QTY) throw new Error('quantity')
  saveCart(
    existing
      ? lines.map((item) => (item.id === line.id ? { ...item, qty: item.qty + 1 } : item))
      : [...lines, { ...line, qty: 1 }],
  )
}

/** Puts the line where `oldId` was, with its quantity; at the end when that line is gone. */
export function replaceCartLine(oldId: string, line: Omit<CartLine, 'qty'>) {
  const lines = loadCart()
  const old = lines.find((item) => item.id === oldId)
  if (!old) return addToCart(line)
  saveCart(lines.map((item) => (item === old ? { ...line, qty: old.qty } : item)))
}

export function setCartQty(id: string, qty: number) {
  if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) throw new Error('quantity')
  saveCart(loadCart().map((line) => (line.id === id ? { ...line, qty } : line)))
}

export function removeCartLine(id: string) {
  saveCart(loadCart().filter((line) => line.id !== id))
}

/** The explicit way out of damaged data; nothing else may overwrite it. */
export function clearCart() {
  saveCart([])
}

/**
 * Delivery amounts in shekels: the cheapest area's fee and the free delivery amount. The fee itself depends on the
 * area, chosen at checkout. These are used until the admin panel's values arrive from the API.
 */
export interface Rates {
  from: number
  freeFrom: number
}
export const DEFAULT_RATES: Rates = { from: 25, freeFrom: 500 }

export const cartSubtotal = (lines: CartLine[]) =>
  lines.reduce((sum, line) => sum + line.price * line.qty, 0)

export const freeDelivery = (subtotal: number, rates = DEFAULT_RATES) => subtotal >= rates.freeFrom

export function cartCount() {
  try {
    return loadCart().reduce((sum, line) => sum + line.qty, 0)
  } catch {
    return 0
  }
}
