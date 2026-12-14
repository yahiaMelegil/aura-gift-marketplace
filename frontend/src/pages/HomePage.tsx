import { useDocumentTitle } from '../app/useDocumentTitle'
import { FeaturedBoxes } from '../components/home/FeaturedBoxes'
import { Hero } from '../components/home/Hero'
import { Marquee } from '../components/home/Marquee'
import { UnwrapStage } from '../components/home/UnwrapStage'
import { useI18n } from '../i18n/context'

export function HomePage() {
  const { t } = useI18n()
  useDocumentTitle(t.home.title)

  return (
    <div className="relative isolate">
      <Hero />
      <Marquee items={t.home.marquee} />
      <UnwrapStage />
      <FeaturedBoxes />
    </div>
  )
}
