import { Gift, Minus, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { builtInBuilder } from '../../content/builderContent'
import { useBuilderCatalog } from '../../hooks/useBuilderCatalog'
import { useI18n } from '../../i18n/context'
import type { CustomBox } from '../../lib/builder'
import { MAX_QTY, removeCartLine, setCartQty, type CartLine } from '../../lib/cart'
import { catalogPictures } from '../../lib/catalogAssets'
import { cn } from '../../lib/cn'
import { formatMoney, formatNumber } from '../../lib/format'
import { BoxDetails } from './BoxDetails'
import { BoxProblemNotice } from './BoxProblemNotice'
import { ProductProblemNotice } from './ProductProblemNotice'

const stepper =
  'flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-300 hover:bg-muted hover:text-primary focus-visible:outline-2 focus-visible:outline-ring active:scale-90 disabled:cursor-not-allowed disabled:opacity-35'

const frame = 'relative aspect-[3/2] w-full overflow-hidden rounded-sm bg-muted'
const cover = 'absolute inset-0 h-full w-full object-cover'

const NoPicture = () => (
  <div className="absolute inset-0 flex items-center justify-center bg-primary">
    <Gift className="h-8 w-8 text-secondary" aria-hidden="true" />
  </div>
)

/** The packaging of a custom box: as offered now, or as kept with the line. */
function BoxPicture({ line, box }: { line: CartLine; box: CustomBox }) {
  const [broken, setBroken] = useState(false)
  const byId = (option: { id: string }) => option.id === box.packaging.id
  const pkg = useBuilderCatalog().packagings.find(byId) ?? builtInBuilder.packagings.find(byId)
  const kept = line.image && /^https?:/.test(line.image) ? line.image : undefined
  const image = pkg?.image || kept

  return (
    <div className={frame}>
      {!broken && image ? (
        <picture>
          {pkg?.thumb && <source media="(max-width: 639px)" srcSet={pkg.thumb} />}
          <img
            src={image}
            alt=""
            width={768}
            height={512}
            decoding="async"
            onError={() => setBroken(true)}
            className={cover}
          />
        </picture>
      ) : (
        <NoPicture />
      )}
    </div>
  )
}

/** Picture of a ready-made box, or a plain gift mark when the file is missing. */
function LinePicture({ line }: { line: CartLine }) {
  const [broken, setBroken] = useState(false)
  // An uploaded picture is a full address; the site's own are found by the box's slug.
  const uploaded = line.image && /^https?:/.test(line.image) ? line.image : undefined
  const compact = uploaded ?? catalogPictures(line.id)?.compact ?? line.image

  return (
    <div className={frame}>
      {!broken && compact ? (
        <img
          src={compact}
          alt=""
          width={480}
          height={360}
          decoding="async"
          onError={() => setBroken(true)}
          className={cover}
        />
      ) : (
        <NoPicture />
      )}
    </div>
  )
}

/**
 * One cart line. `label` names the line for the buttons, so two boxes with the same packaging stay
 * distinguishable for screen readers. `onRemoved` lets the page move the focus.
 */
export function CartLineCard({
  line,
  label,
  onRemoved,
}: {
  line: CartLine
  label: string
  onRemoved: () => void
}) {
  const { lang, t } = useI18n()
  const [failed, setFailed] = useState(false)
  const box = line.custom && line.configuration ? (line.configuration as CustomBox) : undefined
  const title = box ? box.packaging.name[lang] : line.name[lang]
  const change = (action: () => void) => {
    try {
      action()
      setFailed(false)
      return true
    } catch {
      setFailed(true)
      return false
    }
  }
  const atMin = line.qty <= 1
  const atMax = line.qty >= MAX_QTY

  return (
    <li className="rounded-[0.35rem] border border-border/80 bg-card p-4 sm:p-5">
      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start gap-4 sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-5">
        {box ? <BoxPicture line={line} box={box} /> : <LinePicture line={line} />}
        <div className="flex min-w-0 flex-col gap-3 sm:min-h-[9.5rem]">
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
            <div className="min-w-0">
              {box && (
                <span className="inline-block rounded-full bg-primary/10 px-3 py-0.5 text-xs font-medium text-primary">
                  {t.cart.custom}
                </span>
              )}
              <h2 className="font-display mt-1 text-xl leading-tight font-bold break-words text-primary sm:text-2xl">
                {title}
              </h2>
              {!box && line.detail && (
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                  {line.detail[lang]}
                </p>
              )}
            </div>
            <div className="text-end">
              <p key={line.qty} className="tabular animate-price font-bold text-primary sm:text-lg">
                <bdi>{formatMoney(line.price * line.qty, lang)}</bdi>
              </p>
              {line.qty > 1 && (
                <p className="text-xs text-muted-foreground">
                  {t.cart.unitPrice}: <bdi className="tabular">{formatMoney(line.price, lang)}</bdi>
                </p>
              )}
            </div>
          </div>
          <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2">
            <div
              role="group"
              aria-label={`${t.cart.qty}: ${label}`}
              className="inline-flex items-center rounded-full border border-border"
            >
              <button
                type="button"
                onClick={() => change(() => setCartQty(line.id, line.qty - 1))}
                disabled={atMin}
                title={atMin ? t.cart.qtyMin : undefined}
                aria-label={`${t.cart.decrease}: ${label}`}
                className={stepper}
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="tabular w-9 text-center" aria-live="polite">
                {formatNumber(line.qty, lang)}
              </span>
              <button
                type="button"
                onClick={() => change(() => setCartQty(line.id, line.qty + 1))}
                disabled={atMax}
                title={atMax ? t.cart.qtyMax.replace('%s', formatNumber(MAX_QTY, lang)) : undefined}
                aria-label={`${t.cart.increase}: ${label}`}
                className={stepper}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => change(() => removeCartLine(line.id)) && onRemoved()}
              aria-label={`${t.cart.remove}: ${label}`}
              className={cn(
                'inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm text-muted-foreground transition-colors duration-300 hover:text-destructive focus-visible:outline-2 focus-visible:outline-ring',
              )}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              {t.cart.remove}
            </button>
          </div>
          {failed && (
            <p role="alert" className="text-sm text-destructive">
              {t.cart.error}
            </p>
          )}
        </div>
      </div>
      {box && <BoxProblemNotice line={line} box={box} />}
      {!line.custom && <ProductProblemNotice line={line} />}
      {box && <BoxDetails box={box} />}
    </li>
  )
}
