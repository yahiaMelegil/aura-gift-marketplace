import { Check } from 'lucide-react'
import { packagings } from '../../data/builder'
import type { BuilderState } from '../../hooks/useBuilder'
import { useI18n } from '../../i18n/context'
import { cn } from '../../lib/cn'
import { formatNumber } from '../../lib/format'

export function PackagingStep({ builder }: { builder: BuilderState }) {
  const { lang, t } = useI18n()

  return (
    <>
      <h2 className="font-display text-3xl">{t.build.pickPackaging}</h2>
      <div
        role="radiogroup"
        aria-label={t.build.pickPackaging}
        className="mt-6 grid gap-4 sm:grid-cols-2"
      >
        {packagings.map((option) => {
          const selected = option.id === builder.draft.pkgId
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => builder.choosePackaging(option.id)}
              className={cn(
                'group relative flex gap-5 rounded-sm border bg-card p-5 text-start transition-all duration-500 ease-[var(--ease-luxe)] hover:-translate-y-1 hover:[box-shadow:var(--shadow-luxe)] active:scale-[0.99]',
                selected
                  ? 'shadow-luxe-sm border-primary ring-1 ring-primary'
                  : 'border-border hover:border-secondary',
              )}
            >
              <span className="relative h-24 w-24 shrink-0" aria-hidden="true">
                <span
                  className="absolute inset-x-1 top-4 bottom-0 rounded-[3px] border border-foreground/15 shadow-md"
                  style={{ background: option.swatch }}
                />
                <span
                  className="absolute inset-x-0 top-1 h-5 rounded-[3px] border border-foreground/20 shadow brightness-105 transition-transform duration-500 group-hover:-translate-y-1.5"
                  style={{ background: option.swatch }}
                />
                <span className="absolute top-1 bottom-0 left-1/2 w-2 -translate-x-1/2 bg-secondary/80" />
              </span>
              <span className="flex flex-1 flex-col">
                <span className="font-display text-xl">{option.name[lang]}</span>
                <span className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {option.desc[lang]}
                </span>
                <span className="mt-auto pt-3 text-sm text-muted-foreground">
                  {t.build.capacity}: {formatNumber(option.capacity, lang)}
                </span>
              </span>
              {selected && (
                <span className="animate-pop absolute end-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              )}
            </button>
          )
        })}
      </div>
    </>
  )
}
