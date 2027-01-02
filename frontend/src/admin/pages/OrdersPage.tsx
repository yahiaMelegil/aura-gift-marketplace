import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Eye, X } from 'lucide-react'
import { Link } from 'react-router'
import { formatDateTime, formatMoney } from '../../lib/format'
import { ApiError } from '../api/client'
import { listOrders } from '../api/orders'
import type { OrderSummary } from '../api/types'
import { DataTable, type Column } from '../components/DataTable'
import { latinDigits } from '../components/money'
import { NotificationBadge } from '../components/NotificationBadge'
import { OrderStatusBadge } from '../components/OrderStatusBadge'
import { useTableParams } from '../components/useTableParams'
import { t } from '../i18n'
import { useAdminTitle } from '../layout/useAdminTitle'
import { NOTIFICATION_STATUSES, ORDER_STATUSES, ORDERS_KEY } from '../resources/order'

const words = t.orders

export function OrdersPage() {
  useAdminTitle(words.title)
  const { page, search, filter, setFilter, clear } = useTableParams()
  const status = filter('status')
  const notification = filter('notification')
  const from = filter('from')
  const to = filter('to')
  const filtered = !!(search || status || notification || from || to)

  const { data, error, isPending, refetch } = useQuery({
    queryKey: [...ORDERS_KEY, 'list', page, search, status, notification, from, to],
    // A phone number may be typed in Arabic digits; they are stored in Latin ones.
    queryFn: ({ signal }) =>
      listOrders({ page, search: latinDigits(search), status, notification, from, to }, signal),
    placeholderData: keepPreviousData,
    // Orders arrive while the panel is open.
    staleTime: 0,
  })

  const columns: Column<OrderSummary>[] = [
    {
      key: 'number',
      header: words.number,
      cell: (row) => (
        <Link
          to={`/admin/orders/${row.id}`}
          className="inline-flex min-h-11 items-center font-medium whitespace-nowrap text-primary underline underline-offset-4"
          dir="ltr"
        >
          {row.number}
        </Link>
      ),
    },
    {
      key: 'date',
      header: words.date,
      cell: (row) => <span>{formatDateTime(row.created_at, 'ar')}</span>,
    },
    {
      key: 'customer',
      header: words.customer,
      cell: (row) => (
        <div className="min-w-0">
          <p className="font-medium wrap-anywhere" dir="auto">
            {row.customer_name}
          </p>
          <p className="text-right text-xs text-muted-foreground" dir="ltr">
            {row.phone}
          </p>
        </div>
      ),
    },
    { key: 'area', header: words.area, cell: (row) => <span>{row.area_name.ar}</span> },
    {
      key: 'total',
      header: words.total,
      cell: (row) => (
        <span className="whitespace-nowrap">{formatMoney(row.total_agorot / 100, 'ar')}</span>
      ),
    },
    {
      key: 'status',
      header: words.status,
      cell: (row) => <OrderStatusBadge status={row.status} />,
    },
    {
      key: 'notification',
      header: words.notify.column,
      cell: (row) =>
        row.notification_status ? (
          <NotificationBadge status={row.notification_status} />
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      key: 'actions',
      header: t.records.actions,
      cell: (row) => (
        <Link
          to={`/admin/orders/${row.id}`}
          className="admin-btn admin-btn-quiet"
          aria-label={words.open(row.number)}
        >
          <Eye aria-hidden className="size-4" />
          {words.view}
        </Link>
      ),
    },
  ]

  return (
    <>
      <div className="mb-6">
        <h1 className="font-serif text-3xl font-bold">{words.title}</h1>
        <p className="mt-1 text-muted-foreground">{words.intro}</p>
      </div>

      <div className="mb-3 flex flex-wrap items-end gap-3">
        <label className="text-sm">
          <span className="mb-1 block font-medium">{words.status}</span>
          <select
            className="field w-44"
            value={status}
            onChange={(event) => setFilter('status', event.target.value)}
          >
            <option value="">{words.allStatuses}</option>
            {ORDER_STATUSES.map((value) => (
              <option key={value} value={value}>
                {words.statuses[value]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium">{words.notify.filter}</span>
          <select
            className="field w-44"
            value={notification}
            onChange={(event) => setFilter('notification', event.target.value)}
          >
            <option value="">{words.notify.all}</option>
            {NOTIFICATION_STATUSES.map((value) => (
              <option key={value} value={value}>
                {words.notify.statuses[value]}
              </option>
            ))}
          </select>
        </label>
        {(
          [
            ['from', words.from, from],
            ['to', words.to, to],
          ] as const
        ).map(([key, label, value]) => (
          <label key={key} className="text-sm">
            <span className="mb-1 block font-medium">{label}</span>
            <input
              type="date"
              className="field w-44"
              value={value}
              onChange={(event) => setFilter(key, event.target.value)}
            />
          </label>
        ))}
        {filtered && (
          <button type="button" className="admin-btn admin-btn-quiet" onClick={clear}>
            <X aria-hidden className="size-4" />
            {words.clear}
          </button>
        )}
      </div>

      <DataTable
        caption={words.title}
        columns={columns}
        rows={data?.data ?? []}
        getKey={(row) => row.id}
        lastPage={data?.meta.last_page}
        loading={isPending}
        emptyText={filtered ? t.table.empty : words.empty}
        error={error && !data ? (error instanceof ApiError ? error.message : t.errors.server) : ''}
        onRetry={() => void refetch()}
      />
    </>
  )
}
