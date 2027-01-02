import { ArrowRight, ShoppingBag } from 'lucide-react'
import { Link } from 'react-router'
import { useI18n } from '../../i18n/context'
import { useSiteContent } from '../../hooks/useSiteContent'
import { cn } from '../../lib/cn'
import { formatMoney } from '../../lib/format'

const checkout = 'mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-full text-sidebar'

export function CartSummary({
  subtotal,
  free,
  blocked,
}: {
  subtotal: number
  free: boolean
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
            <dd className={free ? 'text-summary-highlight' : 'tabular'}>
              {free ? t.cart.free : t.cart.feeFrom.replace('%s', formatMoney(rates.from, lang))}
            </dd>
          </div>
        </dl>
        {!free && (
          <p className="mt-3 text-sm text-sidebar-foreground/80">
            {t.cart.byArea.replace('%s', formatMoney(rates.freeFrom, lang))}
          </p>
        )}
        <div className="my-5 h-px bg-summary-highlight/70" />
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-lg">{t.cart.total}</span>
          <span
            key={subtotal}
            className="font-display tabular animate-price text-4xl text-summary-highlight"
          >
            <bdi>{formatMoney(subtotal, lang)}</bdi>
          </span>
        </div>
        {blocked ? (
          <>
            <button
              type="button"
              disabled
              aria-describedby="checkout-blocked"
              className={cn(checkout, 'cursor-not-allowed bg-secondary/60')}
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              {t.cart.checkout}
            </button>
            <p id="checkout-blocked" className="mt-3 text-center text-sm">
              {t.cart.fixFirst}
            </p>
          </>
        ) : (
          <Link
            to={`/${lang}/checkout`}
            className={cn(
              checkout,
              'bg-secondary transition-transform focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring active:scale-[0.98]',
            )}
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            {t.cart.checkout}
          </Link>
        )}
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
