import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import { useI18n } from '../../i18n/context'
import { LogoMark } from '../brand/Logo'
import { Parallax } from '../motion/Parallax'
import { Reveal } from '../motion/Reveal'
import { ScrollText } from '../motion/ScrollText'

export function AtelierSection() {
  const { lang, t } = useI18n()

  return (
    <section className="mx-auto grid max-w-7xl items-center gap-16 px-5 py-28 md:grid-cols-12 md:px-10 md:py-40">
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
          <LogoMark className="h-12 w-12" />
        </div>
      </Reveal>
      <div className="md:col-span-7 md:ps-10">
        <Reveal>
          <p className="eyebrow eyebrow-line">{t.home.atelierEyebrow}</p>
          <h2 className="font-display mt-5 text-4xl leading-tight md:text-6xl">
            {t.home.atelierTitle}
          </h2>
        </Reveal>
        <ScrollText
          text={t.home.atelierBody}
          className="font-display mt-10 text-2xl leading-[1.5] md:text-4xl md:leading-[1.45]"
        />
        <Reveal delay={150}>
          <Link to={`/${lang}/about`} className="link-line mt-10 text-primary">
            {t.home.atelierCta}
            <ArrowUpRight className="arrow h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
          </Link>
        </Reveal>
      </div>
    </section>
  )
}
