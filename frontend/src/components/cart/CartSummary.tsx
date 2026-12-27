import { ArrowRight, ShoppingBag } from 'lucide-react'
import { Link } from 'react-router'
import { useI18n } from '../../i18n/context'
import { useSiteContent } from '../../hooks/useSiteContent'
import { formatMoney } from '../../lib/format'

export function CartSummary({
  subtotal,
  shipping,
  total,
  blocked,
}: {
  subtotal: number
  shipping: number
  total: number
  /** A box in the cart cannot be ordered as it is. */
  blocked: boolean
}) {
  const { lang, t } = useI18n()
  const { rates } = useSiteContent()

  return (
    <aside aria-labelledby="cart-summary-title" className="lg:self-start">
      <div className="on-dark shadow-luxe-lg rounded-[0.35rem] bg-sidebar p-6 text-sidebar-foreground sm:p-8 lg:sticky lg:top-24">
        <h2 id="cart-summary-title" className="font-display text-2xl font-bold">
          {t.cart.summary}
        </h2>
        <dl className="mt-5 space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <dt>{t.cart.subtotal}</dt>
            <dd className="tabular">
              <bdi>{formatMoney(subtotal, lang)}</bdi>
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt>{t.cart.delivery}</dt>
            <dd className={shipping === 0 ? 'text-summary-highlight' : 'tabular'}>
              {shipping === 0 ? t.cart.free : <bdi>{formatMoney(shipping, lang)}</bdi>}
            </dd>
          </div>
        </dl>
        {shipping > 0 && (
          <p className="mt-3 text-sm text-sidebar-foreground/80">
            {t.cart.freeFrom.replace('%s', formatMoney(rates.freeFrom, lang))}
          </p>
        )}
        <div className="my-5 h-px bg-summary-highlight/70" />
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-lg">{t.cart.total}</span>
          <span
            key={total}
            className="font-display tabular animate-price text-4xl text-summary-highlight"
          >
            <bdi>{formatMoney(total, lang)}</bdi>
          </span>
        </div>
        {/* Checkout is built with the backend; until then the button stays off. */}
        <button
          type="button"
          disabled
          aria-describedby="checkout-soon"
          className="mt-6 flex h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-full bg-secondary/85 text-sidebar"
        >
          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          {t.cart.checkout}
        </button>
        <p id="checkout-soon" className="mt-3 text-center text-sm">
          {blocked ? t.cart.fixFirst : t.cart.checkoutSoon}
        </p>
        <p className="mt-1 text-center text-sm text-sidebar-foreground/80">{t.cart.note}</p>
        <Link
          to={`/${lang}/gift-boxes`}
          className="link-line mt-5 flex min-h-11 items-center justify-center gap-3 text-summary-highlight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          {t.cart.continue}
          <ArrowRight className="h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
        </Link>
      </div>
    </aside>
  )
}
