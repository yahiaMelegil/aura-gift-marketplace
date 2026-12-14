import { Check } from 'lucide-react'
import { useI18n } from '../../i18n/context'
import type { BuilderState } from '../../hooks/useBuilder'
import { canOpenStep } from '../../lib/builder'
import { cn } from '../../lib/cn'
import { formatNumber } from '../../lib/format'

export function StepList({ builder }: { builder: BuilderState }) {
  const { lang, t } = useI18n()
  const { draft, setStep } = builder

  return (
    <ol className="flex items-center gap-3" aria-label={t.build.progress}>
      {t.build.steps.map((label, index) => {
        const done = index < draft.step
        const current = index === draft.step
        return (
          <li key={label} className="flex flex-1 items-center gap-3">
            <button
              type="button"
              disabled={!canOpenStep(draft, index) || !!draft.addedLineId}
              onClick={() => setStep(index)}
              aria-current={current ? 'step' : undefined}
              aria-label={label}
              className="flex items-center gap-3 disabled:cursor-not-allowed"
            >
              <span
                className={cn(
                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-sm transition-all duration-500',
                  done && 'border-primary bg-primary text-primary-foreground',
                  current && 'border-primary text-primary ring-4 ring-primary/10',
                  !done && !current && 'border-border text-muted-foreground',
                )}
              >
                {done ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : (
                  formatNumber(index + 1, lang)
                )}
              </span>
              <span
                className={cn(
                  'hidden text-sm sm:inline',
                  done || current ? 'text-foreground' : 'text-muted-foreground',
                )}
              >
                {label}
              </span>
            </button>
            {index < t.build.steps.length - 1 && (
              <span className="relative h-px flex-1 bg-border">
                <span
                  className={cn(
                    'absolute inset-0 origin-[left] bg-primary transition-transform duration-700 rtl:origin-[right]',
                    done ? 'scale-x-100' : 'scale-x-0',
                  )}
                />
              </span>
            )}
          </li>
        )
      })}
    </ol>
  )
}
