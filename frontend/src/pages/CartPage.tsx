import { Gift } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { preloadCheckout } from '../app/lazyPages'
import { useDocumentTitle } from '../app/useDocumentTitle'
import { Ribbon } from '../components/brand/Ribbon'
import { CartChanges } from '../components/cart/CartChanges'
import { CartLineCard } from '../components/cart/CartLineCard'
import { CartSummary } from '../components/cart/CartSummary'
import { DemoNotice } from '../components/cart/DemoNotice'
import { useFreshBuilderCatalog } from '../hooks/useBuilderCatalog'
import { useCart } from '../hooks/useCart'
import { useFreshProducts } from '../hooks/useProducts'
import { useI18n } from '../i18n/context'
import type { CustomBox } from '../lib/builder'
import { boxOf, boxProblem, productProblem } from '../lib/boxSync'
import { clearCart, type CartLine } from '../lib/cart'
import { formatNumber } from '../lib/format'
import { plural } from '../lib/plural'

/** Name used by the buttons of a line. Boxes with the same packaging get a number to tell them apart. */
function lineLabels(lines: CartLine[], lang: 'ar' | 'en') {
  const seen = new Map<string, number>()
  const totals = new Map<string, number>()
  for (const line of lines) totals.set(line.name[lang], (totals.get(line.name[lang]) ?? 0) + 1)
  return lines.map((line) => {
    const name = line.name[lang]
    if ((totals.get(name) ?? 0) < 2) return name
    const n = (seen.get(name) ?? 0) + 1
    seen.set(name, n)
    const card = line.custom && line.configuration ? (line.configuration as CustomBox).card : null
    const to = card?.to.trim()
    return `${name} (${formatNumber(n, lang)}${to ? `: ${to}` : ''})`
  })
}

export function CartPage() {
  const { lang, t } = useI18n()
  const { lines, damaged, subtotal, free } = useCart()
  const heading = useRef<HTMLHeadingElement>(null)
  useDocumentTitle(`${t.cart.pageTitle} | ${t.brand}`)
  const boxes = lines.reduce((sum, line) => sum + line.qty, 0)
  const labels = lineLabels(lines, lang)
  const catalog = useFreshBuilderCatalog()
  const products = useFreshProducts()
  const blocked = lines.some((line) => {
    const box = boxOf(line)
    if (box) return !!catalog && !!boxProblem(box, catalog)
    return !!products && !!productProblem(line, products)
  })
  // The checkout page is fetched while the cart is read, so it opens at once.
  const hasLines = lines.length > 0
  useEffect(() => {
    if (hasLines) void preloadCheckout()
  }, [hasLines])

  return (
    <div className="mx-auto max-w-7xl px-5 pt-8 pb-16 md:px-10 lg:pt-10">
      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
        <h1
          ref={heading}
          tabIndex={-1}
          className="font-display text-4xl font-bold text-primary outline-none sm:text-5xl lg:text-6xl"
        >
          {t.cart.title}
        </h1>
        {boxes > 0 && (
          <p className="border-s border-border ps-5 text-lg text-foreground/80">
            {plural(t.cart.boxes, boxes, formatNumber(boxes, lang), lang)}
          </p>
        )}
      </div>
      {damaged && (
        <div
          role="alert"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-sm border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          <p>{t.cart.damaged}</p>
          {/* Clearing is the buyer's own action; damaged data is never overwritten silently. */}
          <button type="button" onClick={clearCart} className="underline">
            {t.cart.clear}
          </button>
        </div>
      )}
      {lines.length > 0 && <CartChanges lines={lines} />}
      {lines.length > 0 && <DemoNotice className="mt-6" />}
      {lines.length === 0 ? (
        !damaged && (
          <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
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
        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-6">
          <ul className="space-y-4">
            {lines.map((line, index) => (
              <CartLineCard
                key={line.id}
                line={line}
                label={labels[index]}
                onRemoved={() => heading.current?.focus()}
              />
            ))}
          </ul>
          <CartSummary subtotal={subtotal} free={free} blocked={blocked} />
        </div>
      )}
    </div>
  )
}
