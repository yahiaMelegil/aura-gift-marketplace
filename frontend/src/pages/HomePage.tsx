import { Fragment } from 'react'
import { useDocumentHead } from '../app/useDocumentHead'
import { AtelierSection } from '../components/home/AtelierSection'
import { BrandPanel } from '../components/home/BrandPanel'
import { FeaturedBoxes } from '../components/home/FeaturedBoxes'
import { Hero } from '../components/home/hero/Hero'
import { Marquee } from '../components/home/Marquee'
import { NotesBand } from '../components/home/NotesBand'
import { Occasions } from '../components/home/Occasions'
import { TypeBand } from '../components/home/TypeBand'
import { UnwrapStage } from '../components/home/UnwrapStage'
import { PageRibbon } from '../components/motion/PageRibbon'
import type { Section } from '../content/pageContent'
import { useHomeContent } from '../hooks/usePageContent'
import { useI18n } from '../i18n/context'

export function HomePage() {
  const { lang, t } = useI18n()
  const { sections, notes } = useHomeContent()
  useDocumentHead('home', t.home.title, { brand: false })

  /** In the admin panel's order; a hidden section is not in the list. */
  const draw = (section: Section, index: number) => {
    switch (section.key) {
      case 'hero':
        return <Hero section={section} />
      case 'marquee': {
        const phrases = section.items.flatMap((item) => item.text?.[lang] ?? [])
        return phrases.length > 0 && <Marquee items={phrases} />
      }
      case 'steps':
        return <UnwrapStage section={section} />
      case 'featured':
        return (
          <FeaturedBoxes
            section={section}
            withNotes={sections[index + 1]?.key === 'notes' && notes.length > 0}
          />
        )
      case 'notes':
        // Right after the featured boxes it is drawn with them.
        return sections[index - 1]?.key !== 'featured' && notes.length > 0 && <NotesBand />
      case 'atelier':
        return <AtelierSection section={section} />
      case 'occasions':
        return <Occasions section={section} />
      case 'type_band':
        return <TypeBand />
      case 'brand':
        return <BrandPanel section={section} />
      default:
        return null
    }
  }

  return (
    <div className="relative isolate">
      <PageRibbon />
      {sections.map((section, index) => (
        <Fragment key={section.key}>{draw(section, index)}</Fragment>
      ))}
    </div>
  )
}
