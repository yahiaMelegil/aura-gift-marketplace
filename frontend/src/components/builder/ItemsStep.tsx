import { Check, Minus, Plus } from 'lucide-react'
import { boxItems } from '../../data/builder'
import type { BuilderState } from '../../hooks/useBuilder'
import { useI18n } from '../../i18n/context'
import { cn } from '../../lib/cn'
import { formatNumber } from '../../lib/format'

const stepper =
  'flex h-8 w-8 items-center justify-center rounded-full hover:text-primary disabled:opacity-30'

export function ItemsStep({ builder }: { builder: BuilderState }) {
  const { lang, t } = useI18n()
  const { draft, used, capacity, setQuantity } = builder
  const full = used >= capacity

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl">{t.build.pickItems}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t.build.itemsHint}</p>
        </div>
        <p className="text-sm text-primary" aria-live="polite">
          {full ? t.build.limit : `${formatNumber(capacity - used, lang)} ${t.build.remaining}`}
        </p>
      </div>
      <div className="mt-4 flex gap-1" aria-hidden="true">
        {Array.from({ length: capacity }, (_, index) => (
          <span
            key={index}
            className={cn(
              'h-1 flex-1 rounded-full transition-colors duration-500',
              index < used ? 'bg-primary' : 'bg-border',
            )}
          />
        ))}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">
        {boxItems.map((item) => {
          const qty = draft.quantities[item.id] ?? 0
          const name = item.name[lang]
          return (
            <div
              key={item.id}
              className={cn(
                'relative flex flex-col overflow-hidden rounded-sm border bg-card transition-all duration-500 ease-[var(--ease-luxe)]',
                qty > 0
                  ? 'shadow-luxe-sm border-primary ring-1 ring-primary'
                  : 'border-border hover:-translate-y-0.5 hover:border-secondary hover:[box-shadow:var(--shadow-luxe-sm)]',
              )}
            >
              <button
                type="button"
                aria-pressed={qty > 0}
                disabled={full}
                onClick={() => setQuantity(item.id, qty + 1)}
                className="flex flex-1 flex-col p-4 text-start active:scale-[0.98] disabled:cursor-not-allowed"
              >
                <span
                  className="mb-4 flex h-16 w-full items-center justify-center rounded-sm bg-muted"
                  aria-hidden="true"
                >
                  <span
                    className={cn(
                      'h-8 w-8 rounded-full shadow-inner transition-transform duration-500',
                      qty > 0 && 'scale-[1.15] -rotate-6',
                    )}
                    style={{
                      background: `radial-gradient(circle at 35% 30%, #fff8, ${item.hue} 60%)`,
                    }}
                  />
                </span>
                <span className="text-xs text-muted-foreground">{item.kind[lang]}</span>
                <span className="mt-0.5 text-sm leading-snug font-medium">{name}</span>
              </button>
              {qty > 0 && (
                <>
                  <div
                    role="group"
                    aria-label={`${t.build.qty}: ${name}`}
                    className="flex items-center justify-between border-t border-border px-2 py-1.5"
                  >
                    <button
                      type="button"
                      onClick={() => setQuantity(item.id, qty - 1)}
                      aria-label={`${t.build.decrease}: ${name}`}
                      className={stepper}
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <span className="text-sm" aria-live="polite">
                      {formatNumber(qty, lang)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity(item.id, qty + 1)}
                      disabled={full}
                      aria-label={`${t.build.increase}: ${name}`}
                      className={stepper}
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <span className="animate-pop pointer-events-none absolute end-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Check className="h-3 w-3" aria-hidden="true" />
                  </span>
                </>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}
