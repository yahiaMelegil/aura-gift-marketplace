import { ChevronDown } from 'lucide-react'
import type { CSSProperties } from 'react'
import type { BuilderState } from '../../hooks/useBuilder'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { useI18n } from '../../i18n/context'
import { IMAGE_SIZES } from '../../lib/builderAssets'
import { formatNumber } from '../../lib/format'
import { Ribbon } from '../brand/Ribbon'
import { CardText } from './CardText'
import { ItemList } from './ItemList'
import { OptionPicture } from './OptionPicture'

/** The packaging step shows the big box picture here, the other steps show the list and the small card. */
function PackagingPreview({ builder }: { builder: BuilderState }) {
  const { lang, t } = useI18n()
  const { pkg } = builder

  return (
    <div className="grid grid-cols-[1fr_1fr] items-center gap-x-4 gap-y-3 lg:block">
      <div className="col-start-1 row-start-1 lg:flex lg:items-center lg:justify-between">
        <h2 className="font-display text-xl text-primary lg:text-2xl">{t.build.boxPreview}</h2>
        <Ribbon className="mt-2 w-24 lg:mt-0" />
      </div>
      <div className="col-start-2 row-span-2 row-start-1 lg:mt-4">
        {pkg ? (
          <OptionPicture
            key={pkg.id}
            src={pkg.image}
            alt={pkg.name[lang]}
            width={IMAGE_SIZES.packagingPreview.width}
            height={IMAGE_SIZES.packagingPreview.height}
            className="aspect-[3/2] w-full animate-in rounded-md object-cover fade-in duration-500"
          />
        ) : (
          <div className="flex aspect-[3/2] w-full items-center justify-center rounded-md border border-dashed border-border bg-muted/50 p-4 text-center text-sm text-muted-foreground">
            {t.build.noPackagingPreview}
          </div>
        )}
      </div>
      {pkg && (
        <div className="col-start-1 row-start-2 lg:mt-4 lg:flex lg:items-center lg:justify-between lg:gap-4">
          <p className="font-display text-xl text-primary">{pkg.name[lang]}</p>
          <span aria-hidden="true" className="hidden h-px flex-1 bg-secondary/60 lg:block" />
          <p className="mt-1 text-muted-foreground lg:mt-0">
            {t.build.capacityIs.replace('%s', formatNumber(pkg.capacity, lang))}
          </p>
        </div>
      )}
    </div>
  )
}

function SummaryList({ builder }: { builder: BuilderState }) {
  const { lang, t } = useI18n()
  const { pkg, style, items, pieces, draft } = builder
  const none = <span className="text-muted-foreground/70">{t.build.none}</span>
  const hasText = !!(draft.to.trim() || draft.message.trim() || draft.from.trim())

  return (
    <>
      <dl className="space-y-5 text-sm">
        <div>
          <dt className="text-muted-foreground">{t.build.packaging}</dt>
          <dd className="mt-1">{pkg ? pkg.name[lang] : none}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">
            {t.build.items} {pieces > 0 && `(${formatNumber(pieces, lang)})`}
          </dt>
          <dd className="mt-1">{pieces > 0 ? <ItemList items={items} /> : none}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{t.build.card}</dt>
          <dd className="mt-1">{style.name[lang]}</dd>
        </div>
      </dl>
      <div className="gold-rule my-5" />
      <div
        role="group"
        aria-label={t.build.cardPreview}
        className="card-frame relative aspect-[5/3] overflow-hidden rounded-sm shadow-lg shadow-primary/15"
        style={
          {
            '--card-ink': style.fg,
            background: style.paper ? `${style.bg} url(${style.paper}) center / cover` : style.bg,
          } as CSSProperties
        }
      >
        <div className="absolute inset-[7%]">
          <CardText builder={builder} compact />
        </div>
        {!hasText && <span className="sr-only">{t.build.cardNone}</span>}
      </div>
    </>
  )
}

export function BoxSummary({ builder }: { builder: BuilderState }) {
  const { lang, t } = useI18n()
  const wide = useMediaQuery('(min-width: 1024px)')
  const { draft, used, capacity } = builder
  const packagingStep = draft.step === 0

  return (
    <aside
      aria-label={t.build.summary}
      className="order-first lg:sticky lg:top-24 lg:order-none lg:self-start"
    >
      <div className="rounded-lg border border-border bg-card/70 p-4 shadow-luxe-sm lg:p-6">
        {packagingStep ? (
          <PackagingPreview builder={builder} />
        ) : wide ? (
          <>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-2xl text-primary">{t.build.summary}</h2>
              <Ribbon className="w-16" />
            </div>
            <SummaryList builder={builder} />
          </>
        ) : (
          <details className="group">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
              <span className="font-display text-lg text-primary">{t.build.summary}</span>
              <span className="flex items-center gap-2 text-sm text-muted-foreground">
                {capacity > 0 &&
                  t.build.capacityLine
                    .replace('%s', formatNumber(used, lang))
                    .replace('%s', formatNumber(capacity, lang))}
                <ChevronDown
                  className="h-4 w-4 transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
                <span className="sr-only">{t.build.summaryShow}</span>
              </span>
            </summary>
            <div className="mt-4">
              <SummaryList builder={builder} />
            </div>
          </details>
        )}
      </div>
    </aside>
  )
}
