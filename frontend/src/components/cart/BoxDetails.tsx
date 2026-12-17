import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { useI18n } from '../../i18n/context'
import type { CustomBox } from '../../lib/builder'
import { formatNumber } from '../../lib/format'
import { plural } from '../../lib/plural'
import { CardPaper } from './CardPaper'

/** Open on desktop, closed on phones; once the buyer toggles it, their choice is kept. */
export function BoxDetails({ box }: { box: CustomBox }) {
  const { lang, t } = useI18n()
  const desktop = useMediaQuery('(min-width: 1024px)')
  const [chosen, setChosen] = useState<boolean | null>(null)
  const open = chosen ?? desktop
  const pieces = box.items.reduce((sum, item) => sum + (item.qty ?? 1), 0)
  const brief = `${plural(t.cart.pieces, pieces, formatNumber(pieces, lang), lang)} • ${t.cart.cardOf.replace('%s', box.card.name[lang])}`

  return (
    <details
      open={open}
      onToggle={(event) => setChosen(event.currentTarget.open)}
      className="group mt-4 rounded-sm border border-border/80 bg-background/50"
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        <span>
          <span className="font-display block text-lg font-bold text-primary">
            {t.cart.details}
          </span>
          <span className="block text-sm text-muted-foreground">{brief}</span>
        </span>
        <ChevronDown
          className="h-5 w-5 shrink-0 text-primary transition-transform group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <div className="grid gap-6 border-t border-border/80 px-4 py-4 lg:grid-cols-2 lg:gap-0">
        <section className="lg:pe-6">
          <h3 className="font-display text-lg font-bold text-primary">{t.cart.contents}</h3>
          <ul className="mt-2 divide-y divide-border/70 text-sm">
            {box.items.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-2">
                <span>{item.name[lang]}</span>
                <span dir="ltr" className="tabular text-muted-foreground">
                  {formatNumber(item.qty ?? 1, lang)} ×
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section className="lg:border-s lg:border-border/80 lg:ps-6">
          <h3 className="font-display text-lg font-bold text-primary">{t.cart.card}</h3>
          <p className="text-sm text-muted-foreground">{box.card.name[lang]}</p>
          <CardPaper card={box.card} />
        </section>
      </div>
    </details>
  )
}
