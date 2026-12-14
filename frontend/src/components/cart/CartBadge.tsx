import { useState } from 'react'
import { useCartCount } from '../../hooks/useCartCount'
import { useI18n } from '../../i18n/context'
import { cn } from '../../lib/cn'
import { formatNumber } from '../../lib/format'

export function CartBadge() {
  const { lang } = useI18n()
  const count = useCartCount()
  // Pulse whenever the number goes up, but not on first load.
  const [seen, setSeen] = useState({ count, bumps: 0 })
  if (seen.count !== count) {
    setSeen({ count, bumps: count > seen.count ? seen.bumps + 1 : seen.bumps })
  }

  if (!count) return null
  return (
    <span
      key={seen.bumps}
      className={cn(
        'absolute -end-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-secondary px-1 text-[11px] font-semibold text-secondary-foreground',
        seen.bumps ? 'animate-bump' : 'animate-pop',
      )}
    >
      {formatNumber(count, lang)}
    </span>
  )
}
