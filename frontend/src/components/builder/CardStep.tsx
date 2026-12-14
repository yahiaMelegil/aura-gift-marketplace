import { cardStyles } from '../../data/builder'
import type { BuilderState } from '../../hooks/useBuilder'
import { useI18n } from '../../i18n/context'
import { MAX_MESSAGE, MAX_NAME } from '../../lib/builder'
import { cn } from '../../lib/cn'
import { formatNumber } from '../../lib/format'
import { CardPreview } from './CardPreview'

export function CardStep({ builder }: { builder: BuilderState }) {
  const { lang, t } = useI18n()
  const { draft, edit } = builder

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div>
        <h2 className="font-display text-3xl">{t.build.writeCard}</h2>
        <fieldset className="mt-6">
          <legend className="mb-3 text-sm">{t.build.cardStyle}</legend>
          <div className="flex flex-wrap gap-2">
            {cardStyles.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={option.id === draft.styleId}
                onClick={() => edit({ styleId: option.id })}
                className={cn(
                  'flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors',
                  option.id === draft.styleId ? 'border-primary text-primary' : 'border-border',
                )}
              >
                <span
                  className="h-4 w-4 rounded-full border border-border"
                  style={{ background: option.bg }}
                  aria-hidden="true"
                />
                {option.name[lang]}
              </button>
            ))}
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
          <p className="mt-1 text-end text-xs text-muted-foreground">
            {formatNumber(draft.message.length, lang)} / {formatNumber(MAX_MESSAGE, lang)}
          </p>
        </div>
      </div>
      <div>
        <p className="mb-3 text-sm text-muted-foreground">{t.build.preview}</p>
        <CardPreview builder={builder} />
      </div>
    </div>
  )
}
