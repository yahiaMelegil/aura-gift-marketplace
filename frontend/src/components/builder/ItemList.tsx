import type { BuilderState } from '../../hooks/useBuilder'
import { useI18n } from '../../i18n/context'
import { formatNumber } from '../../lib/format'

export function ItemList({ items }: { items: BuilderState['items'] }) {
  const { lang } = useI18n()

  return (
    <ul className="space-y-1.5">
      {items.map((item) => (
        <li key={item.id} className="flex justify-between gap-4">
          <span>{item.name[lang]}</span>
          <span className="shrink-0 text-muted-foreground">
            <span dir="ltr">{formatNumber(item.qty, lang)} &times;</span>
          </span>
        </li>
      ))}
    </ul>
  )
}
