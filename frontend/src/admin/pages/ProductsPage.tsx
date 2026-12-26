import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowUpDown, Pencil, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { formatMoney } from '../../lib/format'
import {
  allOccasions,
  listProducts,
  removeRecord,
  setAvailability,
  setVisibility,
} from '../api/catalog'
import { ApiError } from '../api/client'
import type { Product } from '../api/types'
import { useCan } from '../auth/useCan'
import { DataTable, type Column } from '../components/DataTable'
import { DeleteButton } from '../components/DeleteButton'
import { FeaturedPicker } from '../components/FeaturedPicker'
import { ProductThumb } from '../components/ProductThumb'
import { StatusBadge } from '../components/StatusBadge'
import { useTableParams } from '../components/useTableParams'
import { VisibilityToggle } from '../components/VisibilityToggle'
import { t } from '../i18n'
import { useAdminTitle } from '../layout/useAdminTitle'
import { OCCASIONS_KEY, PRODUCTS_KEY } from '../resources/catalogKeys'
import { productRoles } from '../resources/product'

export function ProductsPage() {
  useAdminTitle(t.products.title)
  // Staff read the boxes and say what is available; the server refuses them the rest.
  const admin = useCan(productRoles)
  const client = useQueryClient()
  const { page, search } = useTableParams()
  const { data, error, isPending, refetch } = useQuery({
    queryKey: [...PRODUCTS_KEY, 'list', page, search],
    queryFn: ({ signal }) => listProducts({ page, search }, signal),
    placeholderData: keepPreviousData,
  })
  const occasions = useQuery({
    queryKey: [...OCCASIONS_KEY, 'all'],
    queryFn: ({ signal }) => allOccasions(signal),
    enabled: admin,
  })
  const reload = () => client.invalidateQueries({ queryKey: PRODUCTS_KEY })
  const reasonId = (row: Product) => `locked-${row.id}`
  const locked = (row: Product) => row.featured_position !== null

  const columns: Column<Product>[] = [
    { key: 'picture', header: t.products.picture, cell: (row) => <ProductThumb product={row} /> },
    {
      key: 'name',
      header: t.records.name,
      cell: (row) => (
        <div className="min-w-44">
          <p className="font-medium">{row.name.ar}</p>
          <p className="text-right text-xs text-muted-foreground" dir="ltr" lang="en">
            {row.name.en}
          </p>
          {admin && (
            <p className="mt-1 text-xs text-muted-foreground">
              {occasions.data
                ?.filter((occasion) => row.occasion_ids.includes(occasion.id))
                .map((occasion) => occasion.name.ar)
                .join('، ') || (occasions.data ? t.products.noOccasions : '')}
            </p>
          )}
          {locked(row) && (
            <div className="mt-1">
              <StatusBadge tone="good">{t.products.featured(row.featured_position!)}</StatusBadge>
              {admin && (
                <p id={reasonId(row)} className="mt-1 text-xs text-muted-foreground">
                  {t.products.locked}
                </p>
              )}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'price',
      header: t.products.price,
      cell: (row) => (
        <span className="whitespace-nowrap" dir="ltr">
          {formatMoney(row.price_agorot / 100, 'ar')}
        </span>
      ),
    },
    {
      key: 'available',
      header: t.products.availability,
      cell: (row) => (
        <VisibilityToggle
          visible={row.is_available}
          label={row.name.ar}
          name={t.products.availabilityOf(row.name.ar)}
          words={{ on: t.products.available, off: t.products.unavailable }}
          onChange={async (available) => {
            await setAvailability(row.id, available)
            await reload()
          }}
        />
      ),
    },
    ...(admin
      ? ([
          {
            key: 'visible',
            header: t.records.visibility,
            cell: (row) => (
              <VisibilityToggle
                visible={row.is_visible}
                label={row.name.ar}
                locked={locked(row)}
                describedBy={locked(row) ? reasonId(row) : undefined}
                onChange={async (visible) => {
                  await setVisibility('products', row.id, visible)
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
                  to={`/admin/products/${row.id}`}
                  className="admin-btn admin-btn-quiet"
                  aria-label={t.records.editOf(row.name.ar)}
                >
                  <Pencil aria-hidden className="size-4" />
                  {t.records.edit}
                </Link>
                <DeleteButton
                  name={row.name.ar}
                  text={t.products.deleteText}
                  conflict={t.products.locked}
                  locked={locked(row)}
                  describedBy={locked(row) ? reasonId(row) : undefined}
                  onDelete={async () => {
                    await removeRecord('products', row.id)
                    await reload()
                  }}
                />
              </div>
            ),
          },
        ] satisfies Column<Product>[])
      : []),
  ]

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold">{t.products.title}</h1>
          <p className="mt-1 text-muted-foreground">{t.products.intro}</p>
        </div>
        {admin && (
          <div className="flex gap-2">
            <Link to="/admin/products/order" className="admin-btn admin-btn-quiet">
              <ArrowUpDown aria-hidden className="size-4" />
              {t.records.order}
            </Link>
            <Link to="/admin/products/new" className="admin-btn admin-btn-primary">
              <Plus aria-hidden className="size-4" />
              {t.products.add}
            </Link>
          </div>
        )}
      </div>

      {admin && <FeaturedPicker />}

      <DataTable
        caption={t.products.title}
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
