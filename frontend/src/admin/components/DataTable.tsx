import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import type { ReactNode } from 'react'
import { t } from '../i18n'
import { useTableParams } from './useTableParams'

export interface Column<T> {
  key: string
  header: string
  cell: (row: T) => ReactNode
}

/** A searchable, paged table with its loading, empty and error states. The caller loads the rows. */
export function DataTable<T>({
  caption,
  columns,
  rows,
  getKey,
  lastPage = 1,
  loading = false,
  error,
  onRetry,
}: {
  caption: string
  columns: Column<T>[]
  rows: T[]
  getKey: (row: T) => number
  lastPage?: number
  loading?: boolean
  error?: string
  onRetry?: () => void
}) {
  const { page, search, setPage, setSearch } = useTableParams()
  const state = error ? null : loading ? t.loading : rows.length === 0 ? t.table.empty : null

  return (
    <div>
      <label className="relative mb-3 block max-w-sm">
        <span className="sr-only">{t.table.search}</span>
        <Search
          aria-hidden
          className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="search"
          className="field ps-10"
          placeholder={t.table.search}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </label>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <span className="flex-1">{error}</span>
          {onRetry && (
            <button type="button" onClick={onRetry} className="admin-btn admin-btn-quiet">
              {t.unreachable.retry}
            </button>
          )}
        </div>
      )}

      {!error && (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-sm" aria-busy={loading}>
            <caption className="sr-only">{caption}</caption>
            <thead>
              <tr className="border-b border-border">
                {columns.map((column) => (
                  <th key={column.key} scope="col" className="px-4 py-3 text-start font-semibold">
                    {column.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {state ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-4 py-10 text-center text-muted-foreground"
                  >
                    {state}
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={getKey(row)} className="border-b border-border last:border-0">
                    {columns.map((column) => (
                      <td key={column.key} className="px-4 py-2">
                        {column.cell(row)}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {lastPage > 1 && (
        <nav aria-label={t.table.pages} className="mt-3 flex items-center justify-center gap-3">
          <button
            type="button"
            className="admin-btn admin-btn-quiet"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            <ChevronRight aria-hidden className="size-4" />
            {t.table.previous}
          </button>
          <span className="text-sm">{t.table.page(page, lastPage)}</span>
          <button
            type="button"
            className="admin-btn admin-btn-quiet"
            disabled={page >= lastPage}
            onClick={() => setPage(page + 1)}
          >
            {t.table.next}
            <ChevronLeft aria-hidden className="size-4" />
          </button>
        </nav>
      )}
    </div>
  )
}
