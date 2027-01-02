import { useMemo } from 'react'
import { readProducts } from '../content/catalogContent'
import { useApiContent, useFreshContent } from './useApiContent'

export function useProducts() {
  const data = useApiContent('products')
  return useMemo(() => readProducts(data), [data])
}

/** The boxes as the server offers them in this visit; null until it has answered. */
export function useFreshProducts() {
  const data = useFreshContent('products')
  return useMemo(() => (data === undefined ? null : readProducts(data)), [data])
}
