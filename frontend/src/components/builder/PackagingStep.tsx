import type { BuilderState } from '../../hooks/useBuilder'
import { packagings } from '../../data/builder'
import { useI18n } from '../../i18n/context'
import { IMAGE_SIZES, packagingThumb } from '../../lib/builderAssets'
import { cn } from '../../lib/cn'
import { formatNumber } from '../../lib/format'
import { StepHeading } from './StepHeading'

/** Four pictured options, one choice. Native radios give the arrow-key behaviour for free. */
export function PackagingStep({ builder }: { builder: BuilderState }) {
  const { lang, t } = useI18n()

  return (
    <>
      <StepHeading hint={t.build.pickPackagingHint}>{t.build.headings[0]}</StepHeading>
      <div
        role="radiogroup"
        aria-label={t.build.headings[0]}
        className="mt-6 grid grid-cols-2 gap-3 sm:gap-4"
      >
        {packagings.map((option) => {
          const selected = option.id === builder.draft.pkgId
          return (
            <label
              key={option.id}
              className={cn(
                'relative flex cursor-pointer flex-col rounded-lg border bg-card/60 p-2 transition-[border-color,background-color,box-shadow] duration-300 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring',
                selected
                  ? 'border-primary bg-primary/[0.07] shadow-luxe-sm ring-1 ring-primary'
                  : 'border-border hover:border-secondary',
              )}
            >
              <input
                type="radio"
                name="packaging"
                value={option.id}
                checked={selected}
                onChange={() => builder.choosePackaging(option.id)}
                className="sr-only"
              />
              <img
                src={packagingThumb(option.id)}
                alt=""
                width={IMAGE_SIZES.packagingThumb.width}
                height={IMAGE_SIZES.packagingThumb.height}
                className="aspect-[3/2] w-full rounded-md object-cover"
              />
              <span
                aria-hidden="true"
                className={cn(
                  'absolute start-4 top-4 flex h-6 w-6 items-center justify-center rounded-full border-2 bg-background/90',
                  selected ? 'border-primary' : 'border-foreground/45',
                )}
              >
                {selected && <span className="h-3 w-3 rounded-full bg-primary" />}
              </span>
              <span className="font-display mt-2 px-1 text-lg leading-snug text-primary sm:text-xl">
                {option.name[lang]}
              </span>
              <span className="px-1 pb-1 text-sm text-muted-foreground">
                {t.build.upTo.replace('%s', formatNumber(option.capacity, lang))}
              </span>
            </label>
          )
        })}
      </div>
    </>
  )
}
