import { useSyncExternalStore } from 'react'
import { CART_EVENT, cartCount } from '../lib/cart'

function subscribe(onChange: () => void) {
  window.addEventListener(CART_EVENT, onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(CART_EVENT, onChange)
    window.removeEventListener('storage', onChange)
  }
}

export const useCartCount = () => useSyncExternalStore(subscribe, cartCount)
