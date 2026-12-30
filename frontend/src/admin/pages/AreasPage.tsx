import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowUpDown, Pencil, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { formatMoney } from '../../lib/format'
import { removeRecord, setVisibility } from '../api/catalog'
import { ApiError } from '../api/client'
import { listAreas } from '../api/delivery'
import type { DeliveryArea } from '../api/types'
import { DataTable, type Column } from '../components/DataTable'
import { DeleteButton } from '../components/DeleteButton'
import { useRefusal } from '../components/refusalContext'
import { useTableParams } from '../components/useTableParams'
import { VisibilityToggle } from '../components/VisibilityToggle'
import { t } from '../i18n'
import { useAdminTitle } from '../layout/useAdminTitle'
import { AREAS_KEY } from '../resources/deliveryArea'

export function AreasPage() {
  const words = t['delivery-areas']
  useAdminTitle(words.title)
  const client = useQueryClient()
  const refuse = useRefusal()
  const { page, search } = useTableParams()
  const { data, error, isPending, refetch } = useQuery({
    queryKey: [...AREAS_KEY, 'list', page, search],
    queryFn: ({ signal }) => listAreas({ page, search }, signal),
    placeholderData: keepPreviousData,
  })
  const reload = () => client.invalidateQueries({ queryKey: AREAS_KEY })

  const columns: Column<DeliveryArea>[] = [
    {
      key: 'name',
      header: t.records.name,
      cell: (row) => (
        <div className="min-w-32">
          <p className="font-medium">{row.name.ar}</p>
          <p className="text-right text-xs text-muted-foreground" dir="ltr" lang="en">
            {row.name.en}
          </p>
        </div>
      ),
    },
    {
      key: 'fee',
      header: words.fee,
      cell: (row) => (
        <span className="whitespace-nowrap">{formatMoney(row.fee_agorot / 100, 'ar')}</span>
      ),
    },
    {
      key: 'visible',
      header: t.records.visibility,
      cell: (row) => (
        <VisibilityToggle
          visible={row.is_active}
          label={row.name.ar}
          words={{ on: words.on, off: words.off }}
          onRefused={refuse}
          onChange={async (visible) => {
            await setVisibility('delivery-areas', row.id, visible)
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
            to={`/admin/delivery-areas/${row.id}`}
            className="admin-btn admin-btn-quiet"
            aria-label={t.records.editOf(row.name.ar)}
          >
            <Pencil aria-hidden className="size-4" />
            {t.records.edit}
          </Link>
          <DeleteButton
            name={row.name.ar}
            text={words.deleteText}
            conflict={t.errors.conflict}
            onRefused={refuse}
            onDelete={async () => {
              await removeRecord('delivery-areas', row.id)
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
          <h1 className="font-serif text-3xl font-bold">{words.title}</h1>
          <p className="mt-1 text-muted-foreground">{words.intro}</p>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/delivery-areas/order" className="admin-btn admin-btn-quiet">
            <ArrowUpDown aria-hidden className="size-4" />
            {t.records.order}
          </Link>
          <Link to="/admin/delivery-areas/new" className="admin-btn admin-btn-primary">
            <Plus aria-hidden className="size-4" />
            {words.add}
          </Link>
        </div>
      </div>

      <DataTable
        caption={words.title}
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
