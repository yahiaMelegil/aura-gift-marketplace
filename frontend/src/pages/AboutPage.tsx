import { useDocumentTitle } from '../app/useDocumentTitle'
import { Ribbon } from '../components/brand/Ribbon'
import { Reveal } from '../components/motion/Reveal'
import { useI18n } from '../i18n/context'

const ART = '/images/pages/about'
/** Same order as `t.about.values`. */
const VALUE_ART = ['attention', 'craft', 'calm']

export function AboutPage() {
  const { t } = useI18n()
  useDocumentTitle(`${t.about.pageTitle} | ${t.brand}`)
  const [question, care, categories] = t.about.story

  return (
    <div className="mx-auto max-w-7xl px-5 pt-8 pb-16 md:px-10 lg:pt-10">
      <section className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-5">
          <h1 className="font-display text-4xl leading-tight font-bold text-primary sm:text-5xl lg:text-6xl">
            {t.about.title}
          </h1>
          <div className="mt-5 max-w-prose text-lg leading-relaxed">
            <p>{question}</p>
            <p className="mt-2">{care}</p>
            <Ribbon className="mx-auto my-5" />
            <p className="text-base text-muted-foreground">{categories}</p>
          </div>
        </div>
        <img
          src={`${ART}/workshop.webp`}
          srcSet={`${ART}/workshop-720.webp 720w, ${ART}/workshop.webp 1440w`}
          sizes="(min-width: 1024px) 56vw, 100vw"
          width={1440}
          height={810}
          alt={t.about.workshopAlt}
          fetchPriority="high"
          className="aspect-video h-auto w-full rounded-3xl object-cover lg:col-span-7"
        />
      </section>
      <section className="mt-10 grid gap-10 border-t border-border pt-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-border">
        {t.about.values.map((value, index) => (
          <Reveal key={value.title} delay={index * 120} className="text-center md:px-6">
            {/* The heading and text say it all, so the picture is decorative. */}
            <img
              src={`${ART}/${VALUE_ART[index]}.webp`}
              srcSet={`${ART}/${VALUE_ART[index]}-480.webp 480w, ${ART}/${VALUE_ART[index]}.webp 720w`}
              sizes="(min-width: 768px) 30vw, 100vw"
              width={720}
              height={240}
              alt=""
              loading="lazy"
              className="aspect-[3/1] h-auto w-full rounded-2xl object-cover"
            />
            <h2 className="font-display mt-4 text-2xl font-bold text-primary lg:text-3xl">
              {value.title}
            </h2>
            <p className="mx-auto mt-2 max-w-sm leading-relaxed text-muted-foreground">
              {value.text}
            </p>
          </Reveal>
        ))}
      </section>
    </div>
  )
}
