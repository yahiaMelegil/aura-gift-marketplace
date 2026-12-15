import { Gift } from 'lucide-react'
import { Link } from 'react-router'
import { useDocumentTitle } from '../app/useDocumentTitle'
import { PageIntro } from '../components/brand/PageIntro'
import { Ribbon } from '../components/brand/Ribbon'
import { CartLineRow } from '../components/cart/CartLineRow'
import { CartSummary } from '../components/cart/CartSummary'
import { useCart } from '../hooks/useCart'
import { useI18n } from '../i18n/context'
import { clearCart } from '../lib/cart'

export function CartPage() {
  const { lang, t } = useI18n()
  const { lines, damaged, subtotal, shipping, total } = useCart()
  useDocumentTitle(`${t.cart.pageTitle} | ${t.brand}`)

  return (
    <>
      <PageIntro eyebrow={t.cart.eyebrow} title={t.cart.title} />
      <div className="mx-auto max-w-7xl px-5 py-10 md:px-10">
        {damaged && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-sm border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive"
          >
            <p>{t.cart.damaged}</p>
            {/* Clearing is the buyer's own action; damaged data is never overwritten silently. */}
            <button type="button" onClick={clearCart} className="underline">
              {t.cart.clear}
            </button>
          </div>
        )}
        {lines.length === 0 ? (
          !damaged && (
            <div className="mx-auto flex max-w-md flex-col items-center py-20 text-center">
              <span className="animate-float shadow-luxe flex h-24 w-24 items-center justify-center rounded-full border border-secondary bg-card">
                <Gift className="h-9 w-9 text-primary" aria-hidden="true" />
              </span>
              <p className="font-display mt-6 text-3xl">{t.cart.empty}</p>
              <Ribbon className="mt-4" />
              <Link to={`/${lang}/gift-boxes`} className="btn btn-primary mt-8">
                {t.cart.emptyCta}
              </Link>
            </div>
          )
        ) : (
          <div className="grid gap-10 lg:grid-cols-12">
            <ul className="divide-y divide-border border-y border-border lg:col-span-8">
              {lines.map((line, index) => (
                <CartLineRow key={line.id} line={line} index={index} />
              ))}
            </ul>
            <CartSummary subtotal={subtotal} shipping={shipping} total={total} />
          </div>
        )}
      </div>
    </>
  )
}
