import { Gift, Minus, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useI18n } from '../../i18n/context'
import { MAX_QTY, removeCartLine, setCartQty, type CartLine } from '../../lib/cart'
import { formatMoney, formatNumber } from '../../lib/format'
import type { CustomBox } from '../../lib/builder'

const stepper =
  'flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-300 hover:bg-muted hover:text-primary active:scale-90 disabled:opacity-30'

/** What the buyer chose in the box builder, as plain lines of text. */
function BoxDetails({ box }: { box: CustomBox }) {
  const { lang, t } = useI18n()
  const separator = lang === 'ar' ? '، ' : ', '
  const items = box.items
    .map((item) => `${item.name[lang]} × ${formatNumber(item.qty ?? 1, lang)}`)
    .join(separator)

  return (
    <dl className="mt-2 space-y-1 text-sm break-words text-muted-foreground">
      <div>
        <dt className="inline">{t.build.packaging}: </dt>
        <dd className="inline">{box.packaging.name[lang]}</dd>
      </div>
      {items && (
        <div>
          <dt className="inline">{t.build.items}: </dt>
          <dd className="inline">{items}</dd>
        </div>
      )}
      <div>
        <dt className="inline">{t.build.card}: </dt>
        <dd className="inline">{box.card.name[lang]}</dd>
      </div>
      {(['to', 'from'] as const).map(
        (key) =>
          box.card[key] && (
            <div key={key}>
              <dt className="inline">{t.build[key]}: </dt>
              <dd className="inline">{box.card[key]}</dd>
            </div>
          ),
      )}
      {box.card.message && (
        <div>
          <dt>{t.build.message}:</dt>
          <dd className="whitespace-pre-wrap">{box.card.message}</dd>
        </div>
      )}
    </dl>
  )
}

export function CartLineRow({ line, index }: { line: CartLine; index: number }) {
  const { lang, t } = useI18n()
  const [failed, setFailed] = useState(false)
  const change = (action: () => void) => {
    try {
      action()
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }

  return (
    <li
      className="flex gap-3 py-7 animate-in fade-in slide-in-from-bottom-3 fill-mode-both duration-700 sm:gap-5"
      style={{ animationDelay: `${Math.min(index, 6) * 80}ms` }}
    >
      <div className="shadow-luxe-sm h-28 w-24 shrink-0 overflow-hidden rounded-sm bg-muted">
        {line.image ? (
          <img
            src={line.image}
            alt=""
            width={96}
            height={112}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-primary">
            <Gift className="h-8 w-8 text-secondary" aria-hidden="true" />
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap justify-between gap-2 sm:gap-4">
          <div className="min-w-0">
            {line.custom && <span className="text-xs text-primary">{t.cart.custom}</span>}
            <h2 className="font-display text-xl">{line.name[lang]}</h2>
            {line.configuration ? (
              <BoxDetails box={line.configuration as CustomBox} />
            ) : (
              line.detail && (
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                  {line.detail[lang]}
                </p>
              )
            )}
          </div>
          <p key={line.qty} className="tabular animate-price shrink-0 font-medium text-primary">
            {formatMoney(line.price * line.qty, lang)}
          </p>
        </div>
        <div className="mt-auto flex items-center justify-between pt-4">
          <div
            role="group"
            aria-label={`${t.cart.qty}: ${line.name[lang]}`}
            className="inline-flex items-center rounded-full border border-border"
          >
            <button
              type="button"
              onClick={() => change(() => setCartQty(line.id, line.qty - 1))}
              disabled={line.qty <= 1}
              aria-label={`${t.cart.decrease}: ${line.name[lang]}`}
              className={stepper}
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="tabular w-8 text-center text-sm" aria-live="polite">
              {formatNumber(line.qty, lang)}
            </span>
            <button
              type="button"
              onClick={() => change(() => setCartQty(line.id, line.qty + 1))}
              disabled={line.qty >= MAX_QTY}
              aria-label={`${t.cart.increase}: ${line.name[lang]}`}
              className={stepper}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => change(() => removeCartLine(line.id))}
            aria-label={`${t.cart.remove}: ${line.name[lang]}`}
            className="inline-flex items-center gap-1.5 rounded-full px-2 py-2 text-sm text-muted-foreground transition-colors duration-300 hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            {t.cart.remove}
          </button>
        </div>
        {failed && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {t.cart.error}
          </p>
        )}
      </div>
    </li>
  )
}
