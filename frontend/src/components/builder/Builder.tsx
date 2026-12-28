import { useEffect, useRef } from 'react'
import { ArrowLeft, ArrowRight, Check, RotateCcw, ShoppingBag } from 'lucide-react'
import { Link } from 'react-router'
import { useAfterFirstRender } from '../../hooks/useAfterFirstRender'
import { useBuilder } from '../../hooks/useBuilder'
import { usePageContent } from '../../hooks/usePageContent'
import { useI18n } from '../../i18n/context'
import { canOpenStep, STEP_COUNT } from '../../lib/builder'
import { cn } from '../../lib/cn'
import { formatNumber } from '../../lib/format'
import { plural } from '../../lib/plural'
import { Ribbon } from '../brand/Ribbon'
import { Dialog } from '../ui/Dialog'
import { BoxSummary } from './BoxSummary'
import { CardStep } from './CardStep'
import { ItemsStep } from './ItemsStep'
import { PackagingStep } from './PackagingStep'
import { ReviewStep } from './ReviewStep'
import { StepList } from './StepList'

const STEPS = [PackagingStep, ItemsStep, CardStep, ReviewStep]

export function Builder() {
  const { lang, t } = useI18n()
  const builder = useBuilder()
  const page = usePageContent('builder')
  const { catalog, draft, dropped, failed, full, remaining, setStep, addBox, reset } = builder
  // The title and the steps are drawn first, the pictured choices in a render of their own.
  const ready = useAfterFirstRender()
  const Step = STEPS[draft.step]
  const rtl = lang === 'ar'
  const Next = rtl ? ArrowLeft : ArrowRight
  const Previous = rtl ? ArrowRight : ArrowLeft
  const section = useRef<HTMLElement>(null)
  const firstRender = useRef(true)

  // After a step change the heading takes focus, so keyboard and screen reader users start at the new step.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    section.current?.querySelector('h2')?.focus()
  }, [draft.step])

  const last = draft.step === STEP_COUNT - 1

  return (
    <div className="mx-auto max-w-7xl px-5 pt-8 pb-14 md:px-10 md:pt-10">
      {page.title && (
        <h1 className="font-display text-4xl leading-tight font-bold text-primary sm:text-5xl md:text-6xl">
          {page.title[lang]}
        </h1>
      )}
      {page.lead && <p className="mt-3 text-lg leading-relaxed">{page.lead[lang]}</p>}
      <div className="mt-6 md:mt-8">
        <StepList builder={builder} />
      </div>

      {failed && (
        <div
          role="alert"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-sm border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          <p>{t.build.error}</p>
          {/* The way out of a saved draft that can no longer be read. */}
          <button type="button" onClick={reset} className="underline">
            {t.build.reset}
          </button>
        </div>
      )}

      <Dialog
        open={dropped}
        title={t.build.goneTitle}
        onClose={builder.acceptDropped}
        actions={
          <button type="button" className="btn btn-primary btn-sm" onClick={builder.acceptDropped}>
            {t.build.goneOk}
          </button>
        }
      >
        <p>{t.build.gone}</p>
      </Dialog>

      {!ready ? (
        <div className="min-h-screen" aria-hidden="true" />
      ) : (
        <div
          className={cn(
            'mt-8 grid gap-6 lg:gap-10',
            draft.step === 0 ? 'lg:grid-cols-2' : 'lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]',
          )}
        >
          {draft.addedLineId ? (
            <div className="shadow-luxe rounded-lg border border-border bg-card p-10 text-center animate-in fade-in slide-in-from-bottom-4 duration-700">
              <span className="animate-pop mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Check className="h-7 w-7" aria-hidden="true" />
              </span>
              <h2 className="font-display mt-6 text-3xl" role="status">
                {t.build.added}
              </h2>
              <Ribbon className="mx-auto mt-4" />
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link to={`/${lang}/cart`} className="btn btn-primary btn-sm">
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  {t.nav.cart}
                </Link>
                <button type="button" onClick={reset} className="btn btn-outline btn-sm">
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  {t.build.reset}
                </button>
              </div>
            </div>
          ) : (
            <section
              ref={section}
              key={draft.step}
              aria-label={t.build.headings[draft.step]}
              className={cn(
                'min-w-0 animate-in fade-in duration-500',
                rtl ? 'slide-in-from-left-6' : 'slide-in-from-right-6',
              )}
            >
              <Step builder={builder} />
              <div className="safe-bottom sticky bottom-0 z-20 -mx-5 mt-8 flex flex-wrap items-center gap-3 border-t border-border bg-background/90 px-5 pt-4 backdrop-blur-md md:static md:mx-0 md:bg-transparent md:px-0 md:pt-6 md:backdrop-blur-none">
                {/* On phones the meter is far above the button, so the reason is repeated over it. */}
                {draft.step === 1 && !full && (
                  <p
                    aria-hidden="true"
                    className="basis-full text-center text-xs text-primary md:hidden"
                  >
                    {plural(t.build.remaining, remaining, formatNumber(remaining, lang), lang)}
                  </p>
                )}
                {draft.step > 0 && (
                  <button
                    type="button"
                    onClick={() => setStep(draft.step - 1)}
                    className="btn btn-ghost btn-sm shrink-0 !px-3 sm:!px-[1.4rem]"
                  >
                    <Previous className="h-4 w-4" aria-hidden="true" />
                    {t.build.back}
                  </button>
                )}
                {last ? (
                  <button
                    type="button"
                    onClick={addBox}
                    disabled={!full}
                    className="btn btn-primary btn-sm flex-1 !px-3 sm:!px-[1.4rem] md:ms-auto md:flex-none [&>svg]:shrink-0"
                  >
                    <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                    {t.build.actions[draft.step]}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setStep(draft.step + 1)}
                    disabled={!canOpenStep(draft, draft.step + 1, catalog)}
                    className="btn btn-primary btn-sm flex-1 !px-3 sm:!px-[1.4rem] md:ms-auto md:flex-none [&>svg]:shrink-0"
                  >
                    {t.build.actions[draft.step]}
                    <Next className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </section>
          )}
          <BoxSummary builder={builder} />
        </div>
      )}
    </div>
  )
}
