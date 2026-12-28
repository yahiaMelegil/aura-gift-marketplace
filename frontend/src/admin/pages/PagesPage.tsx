import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil } from 'lucide-react'
import { Link } from 'react-router'
import { ApiError } from '../api/client'
import { listPages, savePage } from '../api/content'
import type { PageRecord } from '../api/types'
import { DataTable, type Column } from '../components/DataTable'
import { useRefusal } from '../components/refusalContext'
import { useTableParams } from '../components/useTableParams'
import { VisibilityToggle } from '../components/VisibilityToggle'
import { t } from '../i18n'
import { useAdminTitle } from '../layout/useAdminTitle'
import { canHide, pagesKey } from '../resources/content'

/** The pages of the site: they exist with it, so they are edited, never added or deleted. */
export function PagesPage() {
  useAdminTitle(t.content.title)
  const client = useQueryClient()
  const refuse = useRefusal()
  const { search } = useTableParams()
  const { data, error, isPending, refetch } = useQuery({
    queryKey: [...pagesKey, 'all'],
    queryFn: ({ signal }) => listPages(signal),
  })
  const reload = () => client.invalidateQueries({ queryKey: pagesKey })

  // Eight pages: the search needs no server.
  const wanted = search.trim().toLowerCase()
  const rows = (data ?? []).filter((page) =>
    [t.content.pageNames[page.key], page.title.ar, page.title.en].some((text) =>
      text.toLowerCase().includes(wanted),
    ),
  )

  const columns: Column<PageRecord>[] = [
    {
      key: 'name',
      header: t.records.name,
      cell: (row) => (
        <div className="min-w-32">
          <p className="font-medium">{t.content.pageNames[row.key]}</p>
          <p className="text-xs text-muted-foreground">{row.title.ar}</p>
        </div>
      ),
    },
    {
      key: 'visible',
      header: t.records.visibility,
      cell: (row) =>
        canHide(row.key) ? (
          <VisibilityToggle
            visible={row.is_visible}
            label={t.content.pageNames[row.key]}
            onRefused={refuse}
            onChange={async (is_visible) => {
              await savePage(row.id, { title: row.title, is_visible, updated_at: row.updated_at })
              await reload()
            }}
          />
        ) : (
          <span className="text-xs text-muted-foreground">{t.content.essential}</span>
        ),
    },
    {
      key: 'actions',
      header: t.records.actions,
      cell: (row) => (
        <Link
          to={`/admin/pages/${row.id}`}
          className="admin-btn admin-btn-quiet"
          aria-label={t.records.editOf(t.content.pageNames[row.key])}
        >
          <Pencil aria-hidden className="size-4" />
          {t.records.edit}
        </Link>
      ),
    },
  ]

  return (
    <>
      <h1 className="font-serif text-3xl font-bold">{t.content.title}</h1>
      <p className="mt-1 mb-6 text-muted-foreground">{t.content.intro}</p>
      <DataTable
        caption={t.content.title}
        columns={columns}
        rows={rows}
        getKey={(row) => row.id}
        loading={isPending}
        error={error && !data ? (error instanceof ApiError ? error.message : t.errors.server) : ''}
        onRetry={() => void refetch()}
      />
    </>
  )
}
