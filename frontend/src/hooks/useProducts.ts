import { useMemo } from 'react'
import { readProducts } from '../content/catalogContent'
import { useApiContent } from './useApiContent'

export function useProducts() {
  const data = useApiContent('products')
  return useMemo(() => readProducts(data), [data])
}
