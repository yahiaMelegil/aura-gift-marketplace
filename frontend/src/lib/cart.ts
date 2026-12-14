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
const MAX_QTY = 99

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

export function cartCount() {
  try {
    return loadCart().reduce((sum, line) => sum + line.qty, 0)
  } catch {
    return 0
  }
}
