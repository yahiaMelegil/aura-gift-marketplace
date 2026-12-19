import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { useI18n } from '../../i18n/context'
import { LogoMark } from '../brand/Logo'
import { SectionHeading } from '../brand/SectionHeading'
import { Parallax } from '../motion/Parallax'
import { Reveal } from '../motion/Reveal'
import { ScrollText } from '../motion/ScrollText'

export function AtelierSection() {
  const { lang, t } = useI18n()

  return (
    <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-16 md:grid-cols-12 md:px-10 md:py-24">
      <Reveal className="relative md:col-span-5" variant="zoom">
        <div
          className="absolute inset-0 -translate-x-4 translate-y-4 rounded-sm border border-secondary/70 rtl:translate-x-4"
          aria-hidden="true"
        />
        <Parallax className="shadow-luxe-lg relative aspect-[4/5] rounded-sm">
          <img
            src="/images/atelier.jpg"
            alt=""
            width={1024}
            height={1024}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </Parallax>
        <div className="shadow-luxe-lg absolute -end-4 -bottom-7 hidden h-24 w-24 items-center justify-center rounded-full bg-background md:flex">
          <LogoMark className="h-14 w-auto" />
        </div>
      </Reveal>
      <div className="md:col-span-7 md:ps-10">
        <Reveal>
          <SectionHeading eyebrow={t.home.atelierEyebrow} title={t.home.atelierTitle} />
        </Reveal>
        <ScrollText
          text={t.home.atelierBody}
          className="font-display mt-8 text-2xl leading-[1.5] md:text-3xl md:leading-[1.5]"
        />
        <Reveal delay={150}>
          <Link
            to={`/${lang}/about`}
            className="mt-8 inline-flex min-h-11 items-center gap-3 border-b border-primary/60 font-medium text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            {t.home.atelierCta}
            <ArrowRight className="h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </Reveal>
      </div>
    </section>
  )
}
