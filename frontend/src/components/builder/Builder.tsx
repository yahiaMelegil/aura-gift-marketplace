import { ArrowLeft, ArrowRight, Check, RotateCcw, ShoppingBag } from 'lucide-react'
import { Link } from 'react-router'
import { useBuilder } from '../../hooks/useBuilder'
import { useI18n } from '../../i18n/context'
import { canOpenStep, STEP_COUNT } from '../../lib/builder'
import { cn } from '../../lib/cn'
import { Ribbon } from '../brand/Ribbon'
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
  const { draft, failed, pkg, used, setStep, addBox, reset } = builder
  const Step = STEPS[draft.step]
  const rtl = lang === 'ar'
  const Next = rtl ? ArrowLeft : ArrowRight
  const Previous = rtl ? ArrowRight : ArrowLeft

  return (
    <div className="mx-auto grid max-w-7xl gap-10 px-5 py-10 md:px-10 lg:grid-cols-12">
      <div className="lg:col-span-8">
        <StepList builder={builder} />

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

        {draft.addedLineId ? (
          <div className="shadow-luxe mt-12 rounded-sm border border-border bg-card p-10 text-center animate-in fade-in slide-in-from-bottom-4 duration-700">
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
            key={draft.step}
            className={cn(
              'mt-10 animate-in fade-in duration-500',
              rtl ? 'slide-in-from-left-6' : 'slide-in-from-right-6',
            )}
          >
            <Step builder={builder} />
            <div className="safe-bottom sticky bottom-0 z-20 -mx-5 mt-10 flex items-center justify-between border-t border-border bg-background/90 px-5 pt-4 backdrop-blur-md md:static md:mx-0 md:bg-transparent md:px-0 md:pt-6 md:backdrop-blur-none">
              <button
                type="button"
                onClick={() => setStep(draft.step - 1)}
                disabled={draft.step === 0}
                className="btn btn-ghost btn-sm"
              >
                <Previous className="h-4 w-4" aria-hidden="true" />
                {t.build.back}
              </button>
              {draft.step < STEP_COUNT - 1 ? (
                <button
                  type="button"
                  onClick={() => setStep(draft.step + 1)}
                  disabled={!canOpenStep(draft, draft.step + 1)}
                  className="btn btn-primary btn-sm"
                >
                  {t.build.next}
                  <Next className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={addBox}
                  disabled={!pkg || used === 0}
                  className="btn btn-primary btn-sm"
                >
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  {t.build.addToCart}
                </button>
              )}
            </div>
          </section>
        )}
      </div>
      <BoxSummary builder={builder} />
    </div>
  )
}
