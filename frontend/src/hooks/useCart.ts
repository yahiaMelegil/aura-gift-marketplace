import { useMemo, useSyncExternalStore } from 'react'
import {
  CART_EVENT,
  CART_KEY,
  cartSubtotal,
  loadCart,
  shippingFor,
  type CartLine,
} from '../lib/cart'

function subscribe(onChange: () => void) {
  window.addEventListener(CART_EVENT, onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(CART_EVENT, onChange)
    window.removeEventListener('storage', onChange)
  }
}

const snapshot = () => localStorage.getItem(CART_KEY)

/** The saved cart, kept in step with every change in this tab and in other tabs. */
export function useCart() {
  const raw = useSyncExternalStore(subscribe, snapshot)
  return useMemo(() => {
    let lines: CartLine[] = []
    let damaged = false
    try {
      lines = loadCart()
    } catch {
      damaged = true
    }
    const subtotal = cartSubtotal(lines)
    const shipping = shippingFor(subtotal)
    return { lines, damaged, subtotal, shipping, total: subtotal + shipping }
    // `raw` is the cart as saved; loadCart() reads the same value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raw])
}
