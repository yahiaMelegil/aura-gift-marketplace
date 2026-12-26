import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowUpDown, Pencil, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { formatMoney } from '../../lib/format'
import { listOptions, saveOption, type BuilderEntity } from '../api/builder'
import { removeRecord, setVisibility } from '../api/catalog'
import { ApiError } from '../api/client'
import type { BoxItem, BuilderOption, CardStyle, Packaging } from '../api/types'
import { DataTable, type Column } from '../components/DataTable'
import { DeleteButton } from '../components/DeleteButton'
import { OptionThumb } from '../components/OptionThumb'
import { useTableParams } from '../components/useTableParams'
import { VisibilityToggle } from '../components/VisibilityToggle'
import { t } from '../i18n'
import { useAdminTitle } from '../layout/useAdminTitle'
import { BUILDER, builderKey } from '../resources/builder'

/** The table of one kind of builder option. */
export function BuilderListPage({ kind }: { kind: BuilderEntity }) {
  const words = t[kind]
  const resource = BUILDER[kind]
  useAdminTitle(words.title)
  const client = useQueryClient()
  const { page, search } = useTableParams()
  const { data, error, isPending, refetch } = useQuery({
    queryKey: [...builderKey(kind), 'list', page, search],
    queryFn: ({ signal }) => listOptions(kind, { page, search }, signal),
    placeholderData: keepPreviousData,
  })
  const reload = () => client.invalidateQueries({ queryKey: builderKey(kind) })

  const special: Record<BuilderEntity, Column<BuilderOption>[]> = {
    packagings: [
      {
        key: 'capacity',
        header: t.builder.capacity,
        cell: (row) => <span>{(row as Packaging).capacity}</span>,
      },
    ],
    'box-items': [
      {
        key: 'slots',
        header: t.builder.slots,
        cell: (row) => <span>{(row as BoxItem).slots}</span>,
      },
      {
        key: 'available',
        header: t.products.availability,
        cell: (row) => (
          <VisibilityToggle
            visible={(row as BoxItem).is_available}
            label={row.name.ar}
            name={t.products.availabilityOf(row.name.ar)}
            words={{ on: t.products.available, off: t.products.unavailable }}
            onChange={async (is_available) => {
              await saveOption(kind, row.id, {
                ...resource.input({ ...resource.values(row), is_available }),
                updated_at: row.updated_at,
              })
              await reload()
            }}
          />
        ),
      },
    ],
    'card-styles': [
      {
        key: 'colors',
        header: t.builder.colorsColumn,
        cell: (row) => {
          const { bg_color, ink_color } = row as CardStyle
          return (
            <span
              className="inline-block rounded-md border border-border px-3 py-1 text-xs font-bold"
              style={{ backgroundColor: bg_color, color: ink_color }}
              dir="ltr"
            >
              {bg_color} / {ink_color}
            </span>
          )
        },
      },
    ],
  }

  const columns: Column<BuilderOption>[] = [
    {
      key: 'picture',
      header: t.products.picture,
      cell: (row) => <OptionThumb record={row} collection={resource.collections[0]} />,
    },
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
      key: 'price',
      header: t.builder.price,
      cell: (row) => (
        <span className="whitespace-nowrap">{formatMoney(row.price_agorot / 100, 'ar')}</span>
      ),
    },
    ...special[kind],
    {
      key: 'visible',
      header: t.records.visibility,
      cell: (row) => (
        <VisibilityToggle
          visible={row.is_visible}
          label={row.name.ar}
          onChange={async (visible) => {
            await setVisibility(kind, row.id, visible)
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
            to={`/admin/${kind}/${row.id}`}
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
            onDelete={async () => {
              await removeRecord(kind, row.id)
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
          <Link to={`/admin/${kind}/order`} className="admin-btn admin-btn-quiet">
            <ArrowUpDown aria-hidden className="size-4" />
            {t.records.order}
          </Link>
          <Link to={`/admin/${kind}/new`} className="admin-btn admin-btn-primary">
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
