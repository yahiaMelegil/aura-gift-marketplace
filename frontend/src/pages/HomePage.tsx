import { useDocumentTitle } from '../app/useDocumentTitle'
import { Hero } from '../components/home/Hero'
import { Marquee } from '../components/home/Marquee'
import { useI18n } from '../i18n/context'

export function HomePage() {
  const { t } = useI18n()
  useDocumentTitle(t.home.title)

  return (
    <div className="relative isolate">
      <Hero />
      <Marquee items={t.home.marquee} />
    </div>
  )
}
