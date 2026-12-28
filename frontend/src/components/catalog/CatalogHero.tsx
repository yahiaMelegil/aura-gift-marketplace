import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { usePageContent } from '../../hooks/usePageContent'
import { useI18n } from '../../i18n/context'
import { CATALOG_HERO } from '../../lib/catalogAssets'
import { cn } from '../../lib/cn'

/**
 * Intro of the gift boxes page. Text and picture sit in separate cells, so they never overlap:
 * the title and link come first, the wide picture follows on phones and sits at the end side on
 * desktop. The picture is mirrored in English so the box stays on the side away from the text.
 */
export function CatalogHero() {
  const { lang, t } = useI18n()
  const page = usePageContent('catalog')
  const section = page.sections.find((each) => each.key === 'hero')
  const wide = section?.image
  // The phone's own picture, or the wide one when only that was uploaded.
  const phone = section?.mobileImage

  return (
    <section className="overflow-hidden border-b border-border/70">
      <div
        className={cn(
          'mx-auto grid max-w-7xl lg:items-stretch',
          section && 'lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]',
        )}
      >
        <div className="px-5 pt-8 pb-6 md:px-10 lg:flex lg:flex-col lg:justify-center lg:py-10">
          {page.title && (
            <h1 className="font-display text-4xl leading-[1.1] font-bold text-primary sm:text-5xl lg:text-6xl">
              {page.title[lang]}
            </h1>
          )}
          {page.lead && (
            <p className="mt-3 max-w-md text-base leading-relaxed text-foreground/80 sm:text-lg">
              {page.lead[lang]}
            </p>
          )}
          <Link
            to={`/${lang}/build-your-box`}
            className="mt-4 inline-flex min-h-11 items-center gap-3 self-start border-b border-primary/60 text-base font-medium text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            {t.catalog.build}
            <ArrowRight className="h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
        {section && (
          <div className="relative overflow-hidden lg:-me-[max(0px,calc((100vw-80rem)/2))] lg:min-h-[17rem]">
            <picture>
              <source
                media="(max-width: 1023px)"
                srcSet={phone?.url ?? CATALOG_HERO.mobile}
                width={phone?.width ?? CATALOG_HERO.mobileSize.width}
                height={phone?.height ?? CATALOG_HERO.mobileSize.height}
              />
              <img
                src={wide?.url ?? CATALOG_HERO.desktop}
                alt={
                  wide
                    ? (wide.alt?.[lang] ?? section.title?.[lang] ?? page.title?.[lang] ?? t.brand)
                    : ''
                }
                width={wide?.width ?? CATALOG_HERO.desktopSize.width}
                height={wide?.height ?? CATALOG_HERO.desktopSize.height}
                fetchPriority="high"
                decoding="async"
                // Only the built-in picture is mirrored: an uploaded one may carry writing.
                className={cn(
                  'aspect-[760/398] w-full object-cover lg:absolute lg:inset-0 lg:aspect-auto lg:h-full',
                  !wide && 'ltr:lg:-scale-x-100',
                )}
              />
            </picture>
            <div
              className="catalog-hero-fade pointer-events-none absolute inset-0 hidden lg:block"
              aria-hidden="true"
            />
          </div>
        )}
      </div>
    </section>
  )
}
