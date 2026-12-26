import { useMemo } from 'react'
import { readOccasions } from '../content/catalogContent'
import { useApiContent } from './useApiContent'

export function useOccasions() {
  const data = useApiContent('occasions')
  return useMemo(() => readOccasions(data), [data])
}
