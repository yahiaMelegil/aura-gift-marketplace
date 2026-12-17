import type { ReactNode } from 'react'
import type { BuilderState } from '../../hooks/useBuilder'
import { useI18n } from '../../i18n/context'
import { cardPaperImage, packagingThumb, productImage } from '../../lib/builderAssets'
import { formatMoney, formatNumber } from '../../lib/format'
import { StepHeading } from './StepHeading'

function Section({
  title,
  label,
  onEdit,
  children,
}: {
  title: string
  label: string
  onEdit: () => void
  children: ReactNode
}) {
  const { t } = useI18n()
  return (
    <section className="flex items-start justify-between gap-4 p-4 sm:p-5">
      <div className="min-w-0 flex-1">
        <h3 className="text-muted-foreground">{title}</h3>
        <div className="mt-2">{children}</div>
      </div>
      <button
        type="button"
        onClick={onEdit}
        aria-label={`${t.build.edit}: ${label}`}
        className="inline-flex min-h-11 shrink-0 items-center text-sm text-primary underline underline-offset-4 decoration-secondary"
      >
        {t.build.edit}
      </button>
    </section>
  )
}

export function ReviewStep({ builder }: { builder: BuilderState }) {
  const { lang, t } = useI18n()
  const { draft, pkg, style, items, used, total, setStep } = builder

  return (
    <>
      <StepHeading hint={t.build.reviewHint}>{t.build.headings[3]}</StepHeading>
      <div className="mt-6 divide-y divide-border rounded-lg border border-border bg-card/70 text-sm">
        {pkg && (
          <Section title={t.build.packaging} label={t.build.packaging} onEdit={() => setStep(0)}>
            <div className="flex items-center gap-4">
              <img
                src={packagingThumb(pkg.id)}
                alt=""
                width={120}
                height={80}
                className="aspect-[3/2] w-28 rounded-md object-cover sm:w-36"
              />
              <p className="font-display text-xl">{pkg.name[lang]}</p>
            </div>
          </Section>
        )}
        <Section
          title={`${t.build.items} (${formatNumber(used, lang)})`}
          label={t.build.items}
          onEdit={() => setStep(1)}
        >
          <ul className="space-y-2">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-3">
                <img
                  src={productImage(item.id)}
                  alt=""
                  width={44}
                  height={35}
                  loading="lazy"
                  className="h-9 w-11 shrink-0 rounded object-cover"
                />
                <span className="flex-1">{item.name[lang]}</span>
                <span className="tabular shrink-0 text-muted-foreground">
                  <span dir="ltr">{formatNumber(item.qty, lang)} &times;</span>
                </span>
              </li>
            ))}
          </ul>
        </Section>
        <Section title={t.build.card} label={t.build.card} onEdit={() => setStep(2)}>
          <div className="flex items-start gap-4">
            <img
              src={cardPaperImage(style.id)}
              alt=""
              width={96}
              height={64}
              className="aspect-[3/2] w-24 shrink-0 rounded-md object-cover sm:w-32"
            />
            <div className="min-w-0 space-y-1">
              <p>{style.name[lang]}</p>
              {(['to', 'from'] as const).map(
                (key) =>
                  draft[key] && (
                    <p key={key} className="break-words">
                      <span className="text-muted-foreground">{t.build[key]}: </span>
                      <bdi>{draft[key]}</bdi>
                    </p>
                  ),
              )}
              <p dir="auto" className="break-words whitespace-pre-wrap text-muted-foreground">
                {draft.message || t.build.noMessage}
              </p>
            </div>
          </div>
        </Section>
        <div className="flex items-baseline justify-between p-4 sm:p-5">
          <p className="font-medium">{t.build.total}</p>
          <p key={total} className="font-display tabular animate-price text-3xl text-primary">
            {formatMoney(total, lang)}
          </p>
        </div>
      </div>
    </>
  )
}
