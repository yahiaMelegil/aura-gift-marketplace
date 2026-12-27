import { Check } from 'lucide-react'
import type { BuilderState } from '../../hooks/useBuilder'
import { useI18n } from '../../i18n/context'
import { canOpenStep } from '../../lib/builder'
import { cn } from '../../lib/cn'
import { formatNumber } from '../../lib/format'

/** One progress bar for the four steps. Only the steps the builder allows right now can be opened. */
export function StepList({ builder }: { builder: BuilderState }) {
  const { lang, t } = useI18n()
  const { catalog, draft, setStep } = builder

  return (
    <nav aria-label={t.build.progress}>
      <ol className="flex items-center gap-1 sm:gap-3">
        {t.build.steps.map((label, index) => {
          const done = index < draft.step
          const current = index === draft.step
          return (
            <li
              key={label}
              className="flex min-w-0 items-center gap-1 sm:gap-3 last:flex-none [&:not(:last-child)]:flex-1"
            >
              <button
                type="button"
                disabled={!canOpenStep(draft, index, catalog) || !!draft.addedLineId}
                onClick={() => setStep(index)}
                aria-current={current ? 'step' : undefined}
                aria-label={label}
                className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full sm:gap-2 disabled:cursor-not-allowed"
              >
                <span
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center sm:h-9 sm:w-9 justify-center rounded-full border text-sm transition-colors duration-500',
                    (done || current) && 'border-primary bg-primary text-primary-foreground',
                    current && 'ring-4 ring-primary/15',
                    !done && !current && 'border-border bg-card/60 text-muted-foreground',
                  )}
                >
                  {done ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    formatNumber(index + 1, lang)
                  )}
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    'text-sm whitespace-nowrap sm:text-base',
                    current
                      ? 'font-semibold text-primary'
                      : done
                        ? 'text-foreground'
                        : 'text-muted-foreground',
                    !current && 'max-[460px]:hidden',
                  )}
                >
                  {label}
                </span>
              </button>
              {index < t.build.steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className={cn('h-px min-w-2 flex-1', done ? 'bg-primary' : 'bg-border')}
                />
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
