import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Printer } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router'
import { formatDateTime, formatDay, formatMoney, formatNumber } from '../../lib/format'
import { ApiError, request } from '../api/client'
import type { Bilingual, Order } from '../api/types'
import { useOrder } from '../api/useOrder'
import { LoadError } from '../components/PageStates'
import { t } from '../i18n'
import { useAdminTitle } from '../layout/useAdminTitle'
import { NotFoundPage } from './NotFoundPage'

const words = t.orders
const money = (agorot: number) => formatMoney(agorot / 100, 'ar')
/** The site's own logo, until one is uploaded in the settings. */
const LOGO = '/brand/aura-logo-480.webp'

interface Brand {
  platform_name?: Bilingual
  logo?: { url: string } | null
}

export function InvoicePage() {
  const { id } = useParams()
  const order = useOrder(id!)
  // Public, so staff can read it too. The invoice still prints without it.
  const brand = useQuery({
    queryKey: ['admin', 'brand'],
    queryFn: ({ signal }) => request<Brand>('/site', { signal, auth: false }),
    retry: false,
  })

  if (order.error instanceof ApiError && order.error.status === 404) return <NotFoundPage />
  if (order.error && !order.data)
    return <LoadError error={order.error} onRetry={() => void order.refetch()} />
  if (!order.data || brand.isPending) return <p role="status">{t.loading}</p>
  return <Invoice order={order.data} brand={brand.data} />
}

function Invoice({ order, brand }: { order: Order; brand?: Brand }) {
  // The delivery slip goes with the gift: the same paper without any price.
  const [params, setParams] = useSearchParams()
  const slip = params.get('doc') === 'slip'
  const title = slip ? words.slipTitle : words.invoiceTitle
  // Also the name the browser suggests for the saved PDF.
  useAdminTitle(`${title} ${order.number}`)
  const name = brand?.platform_name?.ar ?? t.brand

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-3 print:hidden">
        <Link to={`/admin/orders/${order.id}`} className="admin-btn admin-btn-quiet">
          <ArrowRight aria-hidden className="size-4" />
          {words.backToOrder}
        </Link>
        <div role="group" aria-label={words.printKind} className="flex gap-2">
          {[words.invoiceTitle, words.slipTitle].map((label) => (
            <button
              key={label}
              type="button"
              aria-pressed={label === title}
              className="admin-btn admin-btn-quiet aria-pressed:border-primary aria-pressed:bg-accent"
              onClick={() =>
                setParams(label === words.slipTitle ? { doc: 'slip' } : {}, { replace: true })
              }
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="admin-btn admin-btn-primary"
          onClick={() => window.print()}
        >
          <Printer aria-hidden className="size-4" />
          {words.print}
        </button>
      </div>

      <article className="admin-invoice mx-auto max-w-[210mm] rounded-2xl border border-border bg-white p-6 text-sm shadow-sm sm:p-10">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-secondary pb-5">
          <img src={brand?.logo?.url ?? LOGO} alt={name} className="h-20 w-auto max-w-56" />
          <div className="text-end">
            <h1 className="font-serif text-3xl leading-normal font-bold text-primary">{title}</h1>
            <p className="font-medium" dir="ltr">
              {order.number}
            </p>
            <p className="text-muted-foreground">{formatDateTime(order.created_at, 'ar')}</p>
          </div>
        </header>

        <div className="my-6 grid gap-5 sm:grid-cols-3 print:grid-cols-3">
          <Party title={words.orderer} name={order.customer_name} phone={order.phone} />
          <Party
            title={words.recipient}
            name={order.recipient_name}
            phone={order.recipient_phone}
          />
          <div>
            <h2 className="font-semibold text-primary">{words.delivery}</h2>
            <p>{order.area_name.ar}</p>
            <p className="wrap-anywhere whitespace-pre-wrap" dir="auto">
              {order.address}
            </p>
            {order.preferred_delivery_date && (
              <p className="text-muted-foreground">
                {words.preferred}: {formatDay(order.preferred_delivery_date, 'ar')}
              </p>
            )}
          </div>
        </div>

        <table className="w-full border-collapse">
          <thead>
            <tr className="border-y border-border bg-accent text-start">
              <th scope="col" className="px-2 py-2 text-start">
                {words.item}
              </th>
              <th scope="col" className="px-2 py-2 text-start">
                {words.quantity}
              </th>
              {!slip && (
                <>
                  <th scope="col" className="px-2 py-2 text-start max-sm:hidden">
                    {words.unit}
                  </th>
                  <th scope="col" className="px-2 py-2 text-end">
                    {words.lineTotal}
                  </th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {order.lines.map((line, index) => (
              <tr key={index} className="break-inside-avoid border-b border-border align-top">
                <td className="px-2 py-2">
                  <p className="font-medium">{line.name.ar}</p>
                  {!slip && (
                    <p className="text-muted-foreground sm:hidden">
                      {words.unit}: {money(line.unit_price_agorot)}
                    </p>
                  )}
                  {line.items.length > 0 && (
                    <p className="text-muted-foreground">
                      {line.items
                        .map((item) => `${item.name.ar} × ${formatNumber(item.qty, 'ar')}`)
                        .join('، ')}
                    </p>
                  )}
                  {line.contents.length > 0 && (
                    <p className="text-muted-foreground">
                      {line.contents.map((entry) => entry.ar).join('، ')}
                    </p>
                  )}
                  {line.card && (
                    <div className="text-muted-foreground">
                      <p>
                        {words.card}: {line.card.style.ar}
                      </p>
                      {line.card.to && (
                        <p className="wrap-anywhere">
                          {words.cardTo}: <bdi>{line.card.to}</bdi>
                        </p>
                      )}
                      {line.card.message && (
                        <p className="wrap-anywhere whitespace-pre-wrap" dir="auto">
                          {line.card.message}
                        </p>
                      )}
                      {line.card.from && (
                        <p className="wrap-anywhere">
                          {words.cardFrom}: <bdi>{line.card.from}</bdi>
                        </p>
                      )}
                    </div>
                  )}
                </td>
                <td className="px-2 py-2">{formatNumber(line.qty, 'ar')}</td>
                {!slip && (
                  <>
                    <td className="px-2 py-2 whitespace-nowrap max-sm:hidden">
                      {money(line.unit_price_agorot)}
                    </td>
                    <td className="px-2 py-2 text-end whitespace-nowrap">
                      {money(line.line_total_agorot)}
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>

        {!slip && (
          <>
            <dl className="ms-auto mt-4 max-w-64 break-inside-avoid space-y-1">
              <div className="flex justify-between">
                <dt>{words.subtotal}</dt>
                <dd>{money(order.subtotal_agorot)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>{words.fee}</dt>
                <dd>{order.delivery_fee_agorot ? money(order.delivery_fee_agorot) : words.free}</dd>
              </div>
              <div className="flex justify-between border-t-2 border-secondary pt-2 text-lg font-bold text-primary">
                <dt>{words.grand}</dt>
                <dd>{money(order.total_agorot)}</dd>
              </div>
            </dl>
            <p className="mt-2 text-end font-medium">{words.cod}</p>

            <section className="mt-6 break-inside-avoid border-t border-border pt-4 text-xs text-muted-foreground">
              <h2 className="font-semibold">{words.states}</h2>
              {/* Statuses only: notes and staff names are internal. */}
              <p>
                {order.history
                  .filter((entry) => entry.from !== entry.to)
                  .map((entry) => `${words.statuses[entry.to]} (${formatDateTime(entry.at, 'ar')})`)
                  .join(' · ')}
              </p>
            </section>
          </>
        )}
        <p className="mt-6 text-center text-primary">{words.thanks}</p>
      </article>
    </>
  )
}

function Party({ title, name, phone }: { title: string; name: string; phone: string }) {
  return (
    <div>
      <h2 className="font-semibold text-primary">{title}</h2>
      <p className="wrap-anywhere">
        <bdi>{name}</bdi>
      </p>
      <p dir="ltr" className="text-right">
        {phone}
      </p>
    </div>
  )
}
