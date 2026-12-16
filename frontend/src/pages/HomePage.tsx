import { useDocumentTitle } from '../app/useDocumentTitle'
import { AtelierSection } from '../components/home/AtelierSection'
import { BrandPanel } from '../components/home/BrandPanel'
import { FeaturedBoxes } from '../components/home/FeaturedBoxes'
import { Hero } from '../components/home/hero/Hero'
import { Marquee } from '../components/home/Marquee'
import { Occasions } from '../components/home/Occasions'
import { TypeBand } from '../components/home/TypeBand'
import { UnwrapStage } from '../components/home/UnwrapStage'
import { PageRibbon } from '../components/motion/PageRibbon'
import { useI18n } from '../i18n/context'

export function HomePage() {
  const { t } = useI18n()
  useDocumentTitle(t.home.title)

  return (
    <div className="relative isolate">
      <PageRibbon />
      <Hero />
      <Marquee items={t.home.marquee} />
      <UnwrapStage />
      <FeaturedBoxes />
      <AtelierSection />
      <Occasions />
      <TypeBand />
      <BrandPanel />
    </div>
  )
}
