import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowUpDown, Pencil, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { listOccasions, removeRecord, saveOccasion, setVisibility } from '../api/catalog'
import { ApiError } from '../api/client'
import type { Occasion } from '../api/types'
import { DataTable, type Column } from '../components/DataTable'
import { DeleteButton } from '../components/DeleteButton'
import { useTableParams } from '../components/useTableParams'
import { VisibilityToggle } from '../components/VisibilityToggle'
import { t } from '../i18n'
import { useAdminTitle } from '../layout/useAdminTitle'
import { OCCASIONS_KEY } from '../resources/catalogKeys'
import { occasionValues } from '../resources/occasion'

export function OccasionsPage() {
  useAdminTitle(t.occasions.title)
  const client = useQueryClient()
  const { page, search } = useTableParams()
  const { data, error, isPending, refetch } = useQuery({
    queryKey: [...OCCASIONS_KEY, 'list', page, search],
    queryFn: ({ signal }) => listOccasions({ page, search }, signal),
    placeholderData: keepPreviousData,
  })
  const reload = () => client.invalidateQueries({ queryKey: OCCASIONS_KEY })

  const columns: Column<Occasion>[] = [
    {
      key: 'name',
      header: t.records.name,
      cell: (row) => (
        <div className="min-w-32">
          <p className="font-medium">{row.name.ar}</p>
          <p className="text-right text-xs text-muted-foreground" dir="ltr" lang="en">
            {row.name.en} · {row.slug}
          </p>
        </div>
      ),
    },
    {
      key: 'visible',
      header: t.records.visibility,
      cell: (row) => (
        <VisibilityToggle
          visible={row.is_visible}
          label={row.name.ar}
          onChange={async (visible) => {
            await setVisibility('occasions', row.id, visible)
            await reload()
          }}
        />
      ),
    },
    {
      key: 'home',
      header: t.occasions.onHome,
      cell: (row) => (
        <VisibilityToggle
          visible={row.show_on_home}
          label={row.name.ar}
          name={t.occasions.onHomeOf(row.name.ar)}
          words={{ on: t.occasions.yes, off: t.occasions.no }}
          onChange={async (show_on_home) => {
            await saveOccasion(row.id, {
              ...occasionValues(row),
              show_on_home,
              updated_at: row.updated_at,
            })
            await reload()
          }}
        />
      ),
    },
    {
      key: 'actions',
      header: t.records.actions,
      cell: (row) => (
        <div className="flex gap-2">
          <Link
            to={`/admin/occasions/${row.id}`}
            className="admin-btn admin-btn-quiet"
            aria-label={t.records.editOf(row.name.ar)}
          >
            <Pencil aria-hidden className="size-4" />
            {t.records.edit}
          </Link>
          <DeleteButton
            name={row.name.ar}
            text={t.occasions.deleteText}
            conflict={t.occasions.inUse}
            onDelete={async () => {
              await removeRecord('occasions', row.id)
              await reload()
            }}
          />
        </div>
      ),
    },
  ]

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold">{t.occasions.title}</h1>
          <p className="mt-1 text-muted-foreground">{t.occasions.intro}</p>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/occasions/order" className="admin-btn admin-btn-quiet">
            <ArrowUpDown aria-hidden className="size-4" />
            {t.records.order}
          </Link>
          <Link to="/admin/occasions/new" className="admin-btn admin-btn-primary">
            <Plus aria-hidden className="size-4" />
            {t.occasions.add}
          </Link>
        </div>
      </div>

      <DataTable
        caption={t.occasions.title}
        columns={columns}
        rows={data?.data ?? []}
        getKey={(row) => row.id}
        lastPage={data?.meta.last_page}
        loading={isPending}
        error={error && !data ? (error instanceof ApiError ? error.message : t.errors.server) : ''}
        onRetry={() => void refetch()}
      />
    </>
  )
}
