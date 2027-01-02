import { Info } from 'lucide-react'
import { useI18n } from '../../i18n/context'
import { cn } from '../../lib/cn'

/** Where something can be typed: the store is a trial, so nothing real should be. */
export function DemoNotice({ className }: { className?: string }) {
  const { t } = useI18n()

  return (
    <p
      className={cn(
        'flex items-center gap-3 rounded-lg border border-secondary bg-card px-4 py-3 text-sm font-medium text-primary',
        className,
      )}
    >
      <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
      {t.cart.demo}
    </p>
  )
}
