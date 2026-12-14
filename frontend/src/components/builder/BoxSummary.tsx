import type { BuilderState } from '../../hooks/useBuilder'
import { useI18n } from '../../i18n/context'
import { formatNumber } from '../../lib/format'
import { Ribbon } from '../brand/Ribbon'
import { CardPreview } from './CardPreview'
import { ItemList } from './ItemList'

export function BoxSummary({ builder }: { builder: BuilderState }) {
  const { lang, t } = useI18n()
  const { pkg, style, items, used } = builder
  const none = <span className="text-muted-foreground/70">{t.build.none}</span>

  return (
    <aside className="lg:col-span-4" aria-label={t.build.summary}>
      <div className="shadow-luxe-sm sticky top-28 rounded-sm border border-border bg-card p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl">{t.build.summary}</h2>
          <Ribbon className="w-16" />
        </div>
        <dl className="mt-6 space-y-5 text-sm">
          <div>
            <dt className="text-muted-foreground">{t.build.packaging}</dt>
            <dd className="mt-1">{pkg ? pkg.name[lang] : none}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">
              {t.build.items} {used > 0 && `(${formatNumber(used, lang)})`}
            </dt>
            <dd className="mt-1">{used > 0 ? <ItemList items={items} /> : none}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{t.build.card}</dt>
            <dd className="mt-1">{style.name[lang]}</dd>
          </div>
        </dl>
        <div className="gold-rule my-6" />
        <CardPreview builder={builder} small />
      </div>
    </aside>
  )
}
