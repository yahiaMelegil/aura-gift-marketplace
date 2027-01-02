import { useCallback } from 'react'
import { useSearchParams } from 'react-router'

/** A table's page and search live in the address, so a reload or a shared link shows the same rows. */
export function useTableParams() {
  const [params, setParams] = useSearchParams()
  const page = Math.max(1, Number(params.get('page')) || 1)
  const search = params.get('search') ?? ''

  const set = useCallback(
    (key: string, value: string) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current)
          if (value) next.set(key, value)
          else next.delete(key)
          // A new search or filter starts at its first page.
          if (key !== 'page') next.delete('page')
          return next
        },
        { replace: true },
      )
    },
    [setParams],
  )

  return {
    page,
    search,
    setPage: (value: number) => set('page', value > 1 ? String(value) : ''),
    setSearch: (value: string) => set('search', value),
    /** A screen's own filters, kept in the address the same way. */
    filter: (key: string) => params.get(key) ?? '',
    setFilter: set,
    clear: () => setParams({}, { replace: true }),
  }
}
