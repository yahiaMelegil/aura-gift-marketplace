import { useDocumentHead } from '../app/useDocumentHead'
import { NotFoundPage } from '../app/lazyPages'
import { Ribbon } from '../components/brand/Ribbon'
import { Reveal } from '../components/motion/Reveal'
import type { Section } from '../content/pageContent'
import { usePageContent, usePageHidden } from '../hooks/usePageContent'
import { useI18n } from '../i18n/context'
import { cn } from '../lib/cn'

const ART = '/images/pages/about'
/** The built-in pictures of the values, in their fixed order. */
const VALUE_ART = ['attention', 'craft', 'calm']

export function AboutPage() {
  return usePageHidden('about') ? <NotFoundPage /> : <About />
}

function About() {
  const { lang, t } = useI18n()
  const page = usePageContent('about')
  useDocumentHead('about', t.about.pageTitle)

  const title = page.title?.[lang]
  const heading = (
    <>
      {title && (
        <h1 className="font-display text-4xl leading-tight font-bold text-primary sm:text-5xl lg:text-6xl">
          {title}
        </h1>
      )}
      {page.lead && <p className="mt-3 text-lg leading-relaxed">{page.lead[lang]}</p>}
    </>
  )
  // The story carries the title beside its picture. Without it in first place, the title stands alone.
  const storyLeads = page.sections[0]?.key === 'story'

  return (
    <div className="mx-auto max-w-7xl px-5 pt-8 pb-16 md:px-10 lg:pt-10">
      {!storyLeads && heading}
      {page.sections.map((section, index) => {
        if (section.key === 'story')
          return <Story key="story" section={section} heading={index === 0 ? heading : null} />
        if (section.key === 'values') return <Values key="values" section={section} />
        return null
      })}
    </div>
  )
}

/** Every paragraph above the ribbon but the last, which follows it quietly. */
function Story({ section, heading }: { section: Section; heading: React.ReactNode }) {
  const { lang, t } = useI18n()
  const paragraphs = section.items.flatMap((item) => item.text?.[lang] ?? [])
  const last = paragraphs.length > 1 ? paragraphs.pop() : null
  const picture = section.image

  return (
    <section
      className={cn('grid items-center gap-8 lg:grid-cols-12 lg:gap-10', !heading && 'mt-8')}
    >
      <div className="lg:col-span-5">
        {heading}
        <div className="mt-5 max-w-prose text-lg leading-relaxed">
          {paragraphs.map((paragraph, index) => (
            <p key={index} className={index ? 'mt-2' : undefined}>
              {paragraph}
            </p>
          ))}
          {last && (
            <>
              <Ribbon className="mx-auto my-5" />
              <p className="text-base text-muted-foreground">{last}</p>
            </>
          )}
        </div>
      </div>
      <img
        src={picture?.url ?? `${ART}/workshop.webp`}
        srcSet={
          picture
            ? picture.variants.map((size) => `${size.url} ${size.width}w`).join(', ')
            : `${ART}/workshop-720.webp 720w, ${ART}/workshop.webp 1440w`
        }
        sizes="(min-width: 1024px) 56vw, 100vw"
        width={1440}
        height={810}
        alt={
          picture
            ? (picture.alt?.[lang] ?? section.title?.[lang] ?? t.about.title)
            : t.about.workshopAlt
        }
        fetchPriority="high"
        className="aspect-video h-auto w-full rounded-3xl object-cover lg:col-span-7"
      />
    </section>
  )
}

function Values({ section }: { section: Section }) {
  const { lang } = useI18n()

  return (
    <section className="mt-10 grid gap-10 border-t border-border pt-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-border">
      {section.items.map((value, index) => (
        <Reveal key={index} delay={index * 120} className="text-center md:px-6">
          {/* The heading and text say it all, so the picture is decorative. */}
          <img
            src={value.image?.url ?? `${ART}/${VALUE_ART[index]}.webp`}
            srcSet={
              value.image
                ? value.image.variants.map((size) => `${size.url} ${size.width}w`).join(', ')
                : `${ART}/${VALUE_ART[index]}-480.webp 480w, ${ART}/${VALUE_ART[index]}.webp 720w`
            }
            sizes="(min-width: 768px) 30vw, 100vw"
            width={720}
            height={240}
            alt=""
            loading="lazy"
            className="aspect-[3/1] h-auto w-full rounded-2xl object-cover"
          />
          {value.title && (
            <h2 className="font-display mt-4 text-2xl font-bold text-primary lg:text-3xl">
              {value.title[lang]}
            </h2>
          )}
          {value.text && (
            <p className="mx-auto mt-2 max-w-sm leading-relaxed text-muted-foreground">
              {value.text[lang]}
            </p>
          )}
        </Reveal>
      ))}
    </section>
  )
}
