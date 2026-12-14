import type { BuilderState } from '../../hooks/useBuilder'
import { useI18n } from '../../i18n/context'
import { formatMoney, formatNumber } from '../../lib/format'
import { ItemList } from './ItemList'

export function ReviewStep({ builder }: { builder: BuilderState }) {
  const { lang, t } = useI18n()
  const { draft, pkg, style, items, used, total } = builder

  return (
    <>
      <h2 className="font-display text-3xl">{t.build.review}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t.build.reviewHint}</p>
      <dl className="mt-6 divide-y divide-border rounded-sm border border-border bg-card text-sm">
        <div className="p-5">
          <dt className="text-muted-foreground">{t.build.packaging}</dt>
          <dd className="font-display mt-1 text-xl">{pkg?.name[lang]}</dd>
        </div>
        <div className="p-5">
          <dt className="text-muted-foreground">
            {t.build.items} ({formatNumber(used, lang)})
          </dt>
          <dd className="mt-2">
            <ItemList items={items} />
          </dd>
        </div>
        <div className="p-5">
          <dt className="text-muted-foreground">{t.build.card}</dt>
          <dd className="mt-1 space-y-1">
            <p>{style.name[lang]}</p>
            {(['to', 'from'] as const).map(
              (key) =>
                draft[key] && (
                  <p key={key}>
                    <span className="text-muted-foreground">{t.build[key]}: </span>
                    {draft[key]}
                  </p>
                ),
            )}
            <p className="break-words whitespace-pre-wrap text-muted-foreground">
              {draft.message || t.build.noMessage}
            </p>
          </dd>
        </div>
        <div className="flex items-baseline justify-between p-5">
          <dt>{t.build.total}</dt>
          <dd key={total} className="font-display tabular animate-price text-3xl text-primary">
            {formatMoney(total, lang)}
          </dd>
        </div>
      </dl>
    </>
  )
}
