import { useDocumentTitle } from '../app/useDocumentTitle'
import { useI18n } from '../i18n/context'

// Placeholder content until the home section is ported from the design reference.
export function HomePage() {
  const { t } = useI18n()
  useDocumentTitle(t.home.title)

  return (
    <section className="flex min-h-[70dvh] flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="font-display text-5xl text-burgundy">{t.home.heading}</h1>
      <p>{t.home.lead}</p>
      <div className="h-1 w-24 bg-champagne" />
    </section>
  )
}
