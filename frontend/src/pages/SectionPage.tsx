import { useDocumentTitle } from '../app/useDocumentTitle'
import { PageIntro } from '../components/brand/PageIntro'
import { useI18n } from '../i18n/context'

type Section = 'boxes' | 'build' | 'cart' | 'about' | 'contact'

// Placeholder until each section is ported from the design reference.
export function SectionPage({ section }: { section: Section }) {
  const { t } = useI18n()
  const title = t.nav[section]
  useDocumentTitle(`${title} | ${t.brand}`)

  return <PageIntro eyebrow={t.brand} title={title} lead={t.comingSoon} />
}
