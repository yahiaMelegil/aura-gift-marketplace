import { ShoppingBag } from 'lucide-react'
import { Link } from 'react-router'
import { useI18n } from '../../i18n/context'
import { FREE_SHIPPING_FROM } from '../../lib/cart'
import { formatMoney } from '../../lib/format'

export function CartSummary({
  subtotal,
  shipping,
  total,
}: {
  subtotal: number
  shipping: number
  total: number
}) {
  const { lang, t } = useI18n()

  return (
    <aside className="lg:col-span-4">
      <div className="on-dark shadow-luxe-lg sticky top-28 rounded-sm bg-sidebar p-8 text-sidebar-foreground">
        <dl className="space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-sidebar-foreground/70">{t.cart.subtotal}</dt>
            <dd className="tabular">{formatMoney(subtotal, lang)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-sidebar-foreground/70">{t.cart.delivery}</dt>
            <dd className={shipping === 0 ? 'text-secondary' : 'tabular'}>
              {shipping === 0 ? t.cart.free : formatMoney(shipping, lang)}
            </dd>
          </div>
        </dl>
        {shipping > 0 && (
          <p className="mt-3 text-xs text-sidebar-foreground/55">
            {t.cart.freeFrom.replace('%s', formatMoney(FREE_SHIPPING_FROM, lang))}
          </p>
        )}
        <div className="my-5 h-px bg-sidebar-border" />
        <div className="flex items-baseline justify-between">
          <span>{t.cart.total}</span>
          <span key={total} className="font-display tabular animate-price text-3xl text-secondary">
            {formatMoney(total, lang)}
          </span>
        </div>
        {/* Checkout is built with the backend; until then the button stays off. */}
        <button
          type="button"
          disabled
          aria-describedby="checkout-soon"
          className="mt-7 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-secondary text-sm text-secondary-foreground disabled:cursor-not-allowed disabled:opacity-60"
        >
          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          {t.cart.checkout}
        </button>
        <p id="checkout-soon" className="mt-3 text-center text-xs text-sidebar-foreground/55">
          {t.cart.checkoutSoon} {t.cart.note}
        </p>
        <Link
          to={`/${lang}/gift-boxes`}
          className="link-line mt-6 flex justify-center text-sm text-secondary"
        >
          {t.cart.continue}
        </Link>
      </div>
    </aside>
  )
}
