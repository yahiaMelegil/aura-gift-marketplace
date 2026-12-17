import { ArrowRight } from 'lucide-react'
import { useI18n } from '../../i18n/context'

/**
 * "View box". There is no box details page yet (it needs its own Issue), so this is a clearly
 * disabled control, not a link that goes nowhere. Replace the button with a `Link` when the page exists.
 */
export function ViewBoxLink({ name }: { name: string }) {
  const { t } = useI18n()

  return (
    <button
      type="button"
      disabled
      title={t.catalog.soon}
      aria-label={`${t.catalog.view}: ${name} (${t.catalog.soon})`}
      className="inline-flex min-h-11 items-center gap-2 border-b border-border text-sm text-muted-foreground disabled:cursor-not-allowed"
    >
      <span>{t.catalog.view}</span>
      <ArrowRight className="h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
    </button>
  )
}
