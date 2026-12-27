import { useMemo } from 'react'
import { readBuilder } from '../content/builderContent'
import { useApiContent } from './useApiContent'

export function useBuilderCatalog() {
  const data = useApiContent('builder')
  return useMemo(() => readBuilder(data), [data])
}
