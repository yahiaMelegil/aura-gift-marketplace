import { Check, Minus, Plus } from 'lucide-react'
import type { BuilderState } from '../../hooks/useBuilder'
import { useI18n } from '../../i18n/context'
import { IMAGE_SIZES } from '../../lib/builderAssets'
import { cn } from '../../lib/cn'
import { formatNumber } from '../../lib/format'
import { plural } from '../../lib/plural'
import { OptionPicture } from './OptionPicture'
import { StepHeading } from './StepHeading'

const stepper =
  'flex h-11 w-11 items-center justify-center rounded-md text-primary transition-colors hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-30 sm:h-10 sm:w-10'

export function ItemsStep({ builder }: { builder: BuilderState }) {
  const { lang, t } = useI18n()
  const { catalog, draft, used, capacity, remaining, full, setQuantity } = builder

  return (
    <>
      <StepHeading hint={t.build.itemsHint}>{t.build.headings[1]}</StepHeading>
      <div className="mt-5">
        <p className="text-sm font-medium text-primary" aria-live="polite">
          {t.build.capacityLine
            .replace('%s', formatNumber(used, lang))
            .replace('%s', formatNumber(capacity, lang))}
        </p>
        <div className="mt-2 flex gap-1.5" aria-hidden="true">
          {Array.from({ length: capacity }, (_, index) => (
            <span
              key={index}
              className={cn(
                'h-2.5 flex-1 rounded-full border transition-colors duration-500',
                index < used ? 'border-primary bg-primary' : 'border-border bg-card/60',
              )}
            />
          ))}
        </div>
        <p
          className={cn(
            'mt-2 text-sm',
            full ? 'text-muted-foreground' : 'font-medium text-primary',
          )}
          role="status"
        >
          {full
            ? t.build.limit
            : plural(t.build.remaining, remaining, formatNumber(remaining, lang), lang)}
        </p>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {catalog.items.map((item) => {
          const qty = draft.quantities[item.id] ?? 0
          const name = item.name[lang]
          return (
            <div
              key={item.id}
              className={cn(
                'relative flex flex-col rounded-lg border bg-card/60 p-2 transition-[border-color,background-color,box-shadow] duration-300',
                qty > 0
                  ? 'border-primary bg-primary/[0.07] shadow-luxe-sm ring-1 ring-primary'
                  : 'border-border hover:border-secondary',
              )}
            >
              <OptionPicture
                src={item.image}
                width={IMAGE_SIZES.product.width}
                height={IMAGE_SIZES.product.height}
                loading="lazy"
                decoding="async"
                className="aspect-[5/4] w-full rounded-md object-cover"
              />
              {qty > 0 && (
                <span className="animate-pop pointer-events-none absolute start-4 top-4 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="sr-only">{t.build.selected}</span>
                </span>
              )}
              <p className="mt-2 flex-1 px-1 text-center text-sm leading-snug font-medium">
                {name}
              </p>
              {qty === 0 ? (
                <button
                  type="button"
                  disabled={!item.available || item.slots > remaining}
                  onClick={() => setQuantity(item.id, 1)}
                  aria-label={`${item.available ? t.build.add : t.catalog.unavailable}: ${name}`}
                  className="mx-auto mt-2 mb-1 min-h-11 w-full max-w-40 rounded-full border border-primary/50 px-4 text-sm text-primary transition-colors hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {item.available ? t.build.add : t.catalog.unavailable}
                </button>
              ) : (
                <div
                  role="group"
                  aria-label={`${t.build.qty}: ${name}`}
                  className="mt-2 mb-1 flex items-center justify-between rounded-md border border-primary/40 bg-background/60"
                >
                  <button
                    type="button"
                    onClick={() => setQuantity(item.id, qty - 1)}
                    aria-label={`${t.build.decrease}: ${name}`}
                    className={stepper}
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="tabular text-sm font-medium" aria-live="polite">
                    {formatNumber(qty, lang)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity(item.id, qty + 1)}
                    disabled={item.slots > remaining}
                    aria-label={`${t.build.increase}: ${name}`}
                    className={stepper}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}
