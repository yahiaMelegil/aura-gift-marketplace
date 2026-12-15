import { useDocumentTitle } from '../app/useDocumentTitle'
import { PageIntro } from '../components/brand/PageIntro'
import { Ribbon } from '../components/brand/Ribbon'
import { Parallax } from '../components/motion/Parallax'
import { Reveal } from '../components/motion/Reveal'
import { useI18n } from '../i18n/context'
import { formatNumber } from '../lib/format'

// The second and third values sit lower, so the row steps down.
const OFFSET = ['', 'md:mt-16', 'md:mt-32']

export function AboutPage() {
  const { lang, t } = useI18n()
  useDocumentTitle(`${t.about.pageTitle} | ${t.brand}`)

  return (
    <>
      <PageIntro eyebrow={t.about.eyebrow} title={t.about.title} />
      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-16 md:grid-cols-12 md:px-10">
        <Reveal className="relative md:col-span-5" variant="zoom">
          <div
            className="absolute inset-0 translate-x-4 translate-y-4 rounded-t-[999px] rounded-b-sm border border-secondary/70 rtl:-translate-x-4"
            aria-hidden="true"
          />
          <Parallax className="shadow-luxe-lg relative aspect-[3/4] rounded-t-[999px] rounded-b-sm">
            <img
              src="/images/atelier.jpg"
              alt=""
              width={1024}
              height={1024}
              className="kenburns h-full w-full object-cover"
            />
          </Parallax>
        </Reveal>
        <Reveal delay={150} className="flex flex-col justify-center md:col-span-6 md:col-start-7">
          <p className="font-display text-2xl leading-relaxed text-foreground md:text-3xl">
            {t.about.p1}
          </p>
          <Ribbon className="my-8" />
          <p className="max-w-lg text-lg leading-relaxed text-muted-foreground">{t.about.p2}</p>
        </Reveal>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-12 md:px-10">
        <div className="grid gap-10 md:grid-cols-3">
          {t.about.values.map((value, index) => (
            <Reveal key={value.title} delay={index * 130} className={OFFSET[index]}>
              <span className="step-num font-display text-6xl leading-none" aria-hidden="true">
                {formatNumber(index + 1, lang)}
              </span>
              <h2 className="font-display mt-4 border-b border-border pb-4 text-3xl text-primary">
                {value.title}
              </h2>
              <p className="mt-4 leading-relaxed text-muted-foreground">{value.text}</p>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  )
}
