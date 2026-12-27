import { useMemo } from 'react'
import { readBuilder } from '../content/builderContent'
import { useApiContent, useFreshContent } from './useApiContent'

export function useBuilderCatalog() {
  const data = useApiContent('builder')
  return useMemo(() => readBuilder(data), [data])
}

/** The options as the server offers them in this visit; null until it has answered. */
export function useFreshBuilderCatalog() {
  const data = useFreshContent('builder')
  return useMemo(() => (data === undefined ? null : readBuilder(data)), [data])
}
