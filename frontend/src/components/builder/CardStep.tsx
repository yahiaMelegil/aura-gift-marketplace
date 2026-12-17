import { cardStyles } from '../../data/builder'
import type { BuilderState } from '../../hooks/useBuilder'
import { useI18n } from '../../i18n/context'
import { MAX_MESSAGE, MAX_NAME } from '../../lib/builder'
import { cardPaperImage, IMAGE_SIZES } from '../../lib/builderAssets'
import { cn } from '../../lib/cn'
import { formatNumber } from '../../lib/format'
import { CardPreview } from './CardPreview'
import { StepHeading } from './StepHeading'

export function CardStep({ builder }: { builder: BuilderState }) {
  const { lang, t } = useI18n()
  const { draft, edit } = builder

  return (
    <div className="grid gap-8 md:grid-cols-2 md:gap-6">
      <div>
        <StepHeading>{t.build.headings[2]}</StepHeading>
        <fieldset className="mt-6">
          <legend className="mb-3 text-sm text-muted-foreground">{t.build.cardStyle}</legend>
          <div className="grid grid-cols-3 gap-2">
            {cardStyles.map((option) => {
              const selected = option.id === draft.styleId
              return (
                <label
                  key={option.id}
                  className={cn(
                    'relative flex cursor-pointer flex-col rounded-lg border bg-card/60 p-1.5 text-center transition-[border-color,box-shadow] duration-300 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring',
                    selected
                      ? 'border-primary ring-1 ring-primary shadow-luxe-sm'
                      : 'border-border hover:border-secondary',
                  )}
                >
                  <input
                    type="radio"
                    name="card-style"
                    value={option.id}
                    checked={selected}
                    onChange={() => edit({ styleId: option.id })}
                    className="sr-only"
                  />
                  <img
                    src={cardPaperImage(option.id)}
                    alt=""
                    width={IMAGE_SIZES.cardPaper.width}
                    height={IMAGE_SIZES.cardPaper.height}
                    className="aspect-[3/2] w-full rounded-md object-cover"
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute start-3 top-3 flex h-5 w-5 items-center justify-center rounded-full border-2 bg-background/90',
                      selected ? 'border-primary' : 'border-foreground/45',
                    )}
                  >
                    {selected && <span className="h-2.5 w-2.5 rounded-full bg-primary" />}
                  </span>
                  <span className="mt-1.5 px-0.5 pb-0.5 text-xs leading-snug sm:text-sm">
                    {option.name[lang]}
                  </span>
                </label>
              )
            })}
          </div>
        </fieldset>
        <div className="mt-6 grid grid-cols-2 gap-3">
          {(['to', 'from'] as const).map((key) => (
            <div key={key}>
              <label htmlFor={`card-${key}`} className="text-sm font-medium">
                {t.build[key]}
              </label>
              <input
                id={`card-${key}`}
                value={draft[key]}
                onChange={(event) => edit({ [key]: event.target.value })}
                maxLength={MAX_NAME}
                className="field mt-1.5"
              />
            </div>
          ))}
        </div>
        <div className="mt-4">
          <label htmlFor="card-message" className="text-sm font-medium">
            {t.build.message}
          </label>
          <textarea
            id="card-message"
            value={draft.message}
            onChange={(event) => edit({ message: event.target.value.slice(0, MAX_MESSAGE) })}
            maxLength={MAX_MESSAGE}
            placeholder={t.build.messagePh}
            rows={5}
            className="field mt-1.5 resize-none"
          />
          <p className="mt-1 text-start text-xs text-muted-foreground">
            <span dir="ltr">
              {formatNumber(draft.message.length, lang)} / {formatNumber(MAX_MESSAGE, lang)}
            </span>
          </p>
        </div>
      </div>
      <CardPreview builder={builder} />
    </div>
  )
}
