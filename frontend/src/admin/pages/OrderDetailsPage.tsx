import { ArrowRight, Printer } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { formatDateTime, formatDay, formatMoney, formatNumber } from '../../lib/format'
import { ApiError } from '../api/client'
import { useOrder } from '../api/useOrder'
import type { Order, OrderLine } from '../api/types'
import { OrderHistory } from '../components/OrderHistory'
import { OrderNotifications } from '../components/OrderNotifications'
import { OrderStatusActions } from '../components/OrderStatusActions'
import { OrderStatusBadge } from '../components/OrderStatusBadge'
import { OrderThumb } from '../components/OrderThumb'
import { LoadError } from '../components/PageStates'
import { t } from '../i18n'
import { useAdminTitle } from '../layout/useAdminTitle'
import { NotFoundPage } from './NotFoundPage'

const words = t.orders
const money = (agorot: number) => formatMoney(agorot / 100, 'ar')

export function OrderDetailsPage() {
  const { id } = useParams()
  const { data, error, isPending, refetch } = useOrder(id!)

  if (error instanceof ApiError && error.status === 404) return <NotFoundPage />
  if (error && !data) return <LoadError error={error} onRetry={() => void refetch()} />
  if (isPending || !data) return <p role="status">{t.loading}</p>
  return <Details key={data.id} order={data} />
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="mb-4 font-serif text-xl font-bold text-primary">{title}</h2>
      {children}
    </section>
  )
}

/** Label and value. What the customer typed is plain text, in its own direction. */
function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="wrap-anywhere whitespace-pre-wrap">{children}</dd>
    </div>
  )
}

function Person({ name, phone }: { name: string; phone: string }) {
  return (
    <dl className="space-y-3">
      <Fact label={words.name}>
        <bdi>{name}</bdi>
      </Fact>
      <Fact label={words.phone}>
        <a href={`tel:${phone}`} dir="ltr" className="inline-flex min-h-11 items-center underline">
          {phone}
        </a>
      </Fact>
    </dl>
  )
}

function Details({ order }: { order: Order }) {
  useAdminTitle(words.heading(order.number))

  return (
    <>
      <Link to="/admin/orders" className="admin-btn admin-btn-quiet mb-4">
        <ArrowRight aria-hidden className="size-4" />
        {words.back}
      </Link>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="me-auto">
          <h1 className="font-serif text-3xl font-bold">
            {words.heading('')}
            <bdi dir="ltr">{order.number}</bdi>
          </h1>
          <p className="mt-1 text-muted-foreground">{formatDateTime(order.created_at, 'ar')}</p>
        </div>
        <OrderStatusBadge status={order.status} />
        <Link to={`/admin/orders/${order.id}/invoice`} className="admin-btn admin-btn-quiet">
          <Printer aria-hidden className="size-4" />
          {words.invoice}
        </Link>
      </div>

      <div className="space-y-6">
        <Card title={words.actions}>
          <OrderStatusActions order={order} />
        </Card>

        <div className="grid gap-6 md:grid-cols-3">
          <Card title={words.orderer}>
            <Person name={order.customer_name} phone={order.phone} />
            <dl className="mt-3">
              <Fact label={words.lang}>{words.langs[order.lang]}</Fact>
            </dl>
          </Card>
          <Card title={words.recipient}>
            <Person name={order.recipient_name} phone={order.recipient_phone} />
          </Card>
          <Card title={words.delivery}>
            <dl className="space-y-3">
              <Fact label={words.area}>{order.area_name.ar}</Fact>
              <Fact label={words.address}>
                <span dir="auto" className="block">
                  {order.address}
                </span>
              </Fact>
              <Fact label={words.preferred}>
                {order.preferred_delivery_date
                  ? formatDay(order.preferred_delivery_date, 'ar')
                  : words.notGiven}
              </Fact>
            </dl>
          </Card>
        </div>

        {order.notes && (
          <Card title={words.customerNotes}>
            <p className="wrap-anywhere whitespace-pre-wrap" dir="auto">
              {order.notes}
            </p>
          </Card>
        )}

        <Card title={words.lines}>
          <ul className="divide-y divide-border">
            {order.lines.map((line, index) => (
              <Line key={index} line={line} />
            ))}
          </ul>
          <dl className="ms-auto mt-4 max-w-xs space-y-1 border-t border-border pt-4 text-sm">
            <Total label={words.subtotal} value={money(order.subtotal_agorot)} />
            <Total
              label={words.fee}
              value={order.delivery_fee_agorot ? money(order.delivery_fee_agorot) : words.free}
            />
            <Total strong label={words.grand} value={money(order.total_agorot)} />
          </dl>
          <p className="mt-2 text-end text-sm text-muted-foreground">{words.cod}</p>
        </Card>

        <Card title={words.notify.title}>
          <OrderNotifications order={order} />
        </Card>

        <Card title={words.history}>
          <OrderHistory order={order} />
        </Card>
      </div>
    </>
  )
}

function Total({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div
      className={
        strong ? 'flex justify-between gap-4 text-lg font-semibold' : 'flex justify-between gap-4'
      }
    >
      <dt>{label}</dt>
      <dd className="whitespace-nowrap">{value}</dd>
    </div>
  )
}

function Line({ line }: { line: OrderLine }) {
  return (
    <li className="py-4 first:pt-0">
      <div className="flex gap-3">
        <OrderThumb url={line.thumbnail} name={line.name.ar} />
        <div className="min-w-0 flex-1">
          <p className="font-medium">{line.name.ar}</p>
          <p className="text-sm text-muted-foreground">
            {words.qty(line.qty)} · {words.unit}: {money(line.unit_price_agorot)}
          </p>
          {line.packaging_price_agorot !== null && (
            <p className="text-sm text-muted-foreground">
              {words.packagingPrice}: {money(line.packaging_price_agorot)}
            </p>
          )}
        </div>
        <p className="font-semibold whitespace-nowrap">{money(line.line_total_agorot)}</p>
      </div>

      {line.contents.length > 0 && (
        <div className="mt-3 text-sm">
          <h3 className="font-semibold">{words.contents}</h3>
          <ul className="list-inside list-disc text-muted-foreground">
            {line.contents.map((entry, index) => (
              <li key={index}>{entry.ar}</li>
            ))}
          </ul>
        </div>
      )}

      {line.items.length > 0 && (
        <div className="mt-3">
          <h3 className="mb-2 text-sm font-semibold">{words.pieces}</h3>
          <ul className="grid gap-2 sm:grid-cols-2">
            {line.items.map((item, index) => (
              <li key={index} className="flex items-center gap-3 rounded-xl bg-accent/50 p-2">
                <OrderThumb url={item.thumbnail} name={item.name.ar} />
                <div className="min-w-0 text-sm">
                  <p className="font-medium">
                    {item.name.ar} × {formatNumber(item.qty, 'ar')}
                  </p>
                  <p className="text-muted-foreground">{money(item.unit_price_agorot)}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {line.card && (
        <div className="mt-3 flex gap-3 rounded-xl border border-border p-3">
          <OrderThumb url={line.card.thumbnail} name={line.card.style.ar} />
          <div className="min-w-0 flex-1 text-sm">
            <h3 className="font-semibold">
              {words.card}: {line.card.style.ar} ({money(line.card.price_agorot)})
            </h3>
            <dl className="mt-1 space-y-1">
              {line.card.to && (
                <Fact label={words.cardTo}>
                  <bdi>{line.card.to}</bdi>
                </Fact>
              )}
              <Fact label={words.cardMessage}>
                <span dir="auto" className="block">
                  {line.card.message || words.noMessage}
                </span>
              </Fact>
              {line.card.from && (
                <Fact label={words.cardFrom}>
                  <bdi>{line.card.from}</bdi>
                </Fact>
              )}
            </dl>
          </div>
        </div>
      )}
    </li>
  )
}
