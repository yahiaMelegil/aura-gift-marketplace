import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import { useI18n } from '../../i18n/context'
import { delay } from '../../lib/delay'
import { HeroBow } from '../brand/HeroBow'
import { Ribbon } from '../brand/Ribbon'
import { Seal } from '../brand/Seal'
import { Magnetic } from '../motion/Magnetic'
import { Parallax } from '../motion/Parallax'

/** A gift that unties itself. */
export function Hero() {
  const { lang, t } = useI18n()
  const h = t.home

  return (
    <section className="relative overflow-hidden">
      <div className="hero-glow pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative mx-auto grid min-h-[calc(100svh-5rem)] max-w-7xl items-center gap-16 px-5 pt-14 pb-24 md:grid-cols-12 md:px-10 md:pt-16 md:pb-28">
        <div className="md:col-span-7">
          <p className="eyebrow eyebrow-line">{h.eyebrow}</p>
          <h1 className="font-display mt-8 text-[clamp(3rem,7.4vw,7rem)] leading-[1] text-foreground">
            <span className="mask-line">
              <span style={delay(150)}>{h.title1}</span>
            </span>{' '}
            <span className="mask-line">
              <span className="text-primary italic" style={delay(340)}>
                {h.title2}
              </span>
            </span>
          </h1>
          <p
            className="hero-fade mt-9 max-w-md text-base leading-relaxed text-muted-foreground md:text-lg"
            style={delay(650)}
          >
            {h.lead}
          </p>
          <div className="hero-fade mt-11 flex flex-wrap items-center gap-3" style={delay(820)}>
            <Magnetic>
              <Link to={`/${lang}/build-your-box`} className="btn btn-primary">
                {h.ctaBuild}
                <ArrowUpRight className="arrow h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
              </Link>
            </Magnetic>
            <Link to={`/${lang}/gift-boxes`} className="btn btn-outline">
              {h.ctaShop}
            </Link>
          </div>
        </div>

        <div className="relative md:col-span-5">
          <div className="gift-arch relative mx-auto max-w-md md:max-w-none">
            <div
              className="hero-fade-soft absolute inset-0 translate-x-4 translate-y-4 rounded-t-[999px] rounded-b-sm border border-secondary/70 rtl:-translate-x-4"
              style={delay(900)}
              aria-hidden="true"
            />
            <div className="relative aspect-[4/5] rounded-t-[999px] rounded-b-sm">
              <Parallax className="shadow-luxe-lg absolute inset-0 rounded-[inherit] bg-muted">
                <img
                  src="/images/hero.jpg"
                  alt=""
                  width={1024}
                  height={1024}
                  fetchPriority="high"
                  className="kenburns h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#34232A]/30 to-transparent" />
              </Parallax>
              {/* The ribbon that wraps the photograph, then slides away */}
              <div className="ribbon-clip" aria-hidden="true">
                <span className="wrap-cover" />
                <span className="ribbon-band ribbon-v" />
                <span className="ribbon-band ribbon-h" />
              </div>
            </div>
            <HeroBow className="bow" />
            <Seal className="hero-fade absolute -end-3 top-[24%] md:-end-8" />
            <div
              className="hero-fade absolute start-0 -bottom-8 hidden w-60 md:block"
              style={delay(1900)}
            >
              <div className="animate-float shadow-luxe-lg rounded-sm border border-border bg-card p-5">
                <p className="font-display text-lg text-primary italic">{h.noteTo}</p>
                <p
                  className="ink mt-2 text-sm leading-relaxed text-muted-foreground"
                  style={delay(2300)}
                >
                  {h.noteBody}
                </p>
                <Ribbon className="mt-3 w-20" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
