import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import type { Occasion } from '../../data/catalog'
import { useOccasions } from '../../hooks/useOccasions'
import { useI18n } from '../../i18n/context'
import { formatNumber } from '../../lib/format'
import { SectionHeading } from '../brand/SectionHeading'
import { Reveal } from '../motion/Reveal'

export function Occasions() {
  const { t } = useI18n()
  const { data } = useOccasions()

  return (
    <section className="mx-auto max-w-7xl px-5 py-16 md:px-10 md:py-24">
      <Reveal>
        <SectionHeading title={t.home.occasionsTitle} lead={t.home.occasionsLead} />
      </Reveal>
      {data && <OccasionList rows={data} />}
    </section>
  )
}

function OccasionList({ rows }: { rows: Occasion[] }) {
  const { lang } = useI18n()

  return (
    <ul className="occ-list mt-10 divide-y divide-border border-y border-border">
      {rows.map((row, index) => (
        <Reveal as="li" key={row.name.en} delay={index * 70} variant="fade" className="occ-row">
          <Link
            to={`/${lang}/gift-boxes`}
            className="occ-link row-sweep -mx-4 flex items-center justify-between gap-3 px-4 md:gap-6 py-6 md:py-8"
          >
            <span className="flex min-w-0 items-baseline gap-4 md:gap-8">
              <span className="occ-index tabular w-8 text-sm text-muted-foreground">
                {formatNumber(index + 1, lang, 2)}
              </span>
              <span className="occ-name font-display text-3xl min-[400px]:text-4xl md:text-6xl">
                {row.name[lang]}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-4 text-sm text-muted-foreground">
              {row.count !== undefined && (
                <span className="tabular">{formatNumber(row.count, lang)}</span>
              )}
              <span className="occ-circle flex h-12 w-12 items-center justify-center rounded-full border border-border">
                <ArrowUpRight className="occ-arrow h-5 w-5 rtl:-scale-x-100" aria-hidden="true" />
              </span>
            </span>
          </Link>
        </Reveal>
      ))}
    </ul>
  )
}
