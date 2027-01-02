import { useLayoutEffect, useRef } from 'react'
import { REDUCED_MOTION } from '../../hooks/useMediaQuery'
import { useI18n } from '../../i18n/context'
import { useSiteContent } from '../../hooks/useSiteContent'
import { formatMoney, formatYear } from '../../lib/format'
import { BackToTop } from './BackToTop'
import { ContactList } from './ContactList'
import { FooterLinks } from './FooterLinks'
import { FooterName } from './FooterName'

/**
 * The footer is a sealed envelope: a darker triangular flap across the full width, a champagne wax
 * seal with the monogram at its tip, then the name of the house, the links, the delivery chips and
 * the contact details. It builds up once when it scrolls into view (and shows at once for reduced
 * motion, without IntersectionObserver, or without JS: the content is visible by default).
 */
export function SiteFooter() {
  const { lang, t } = useI18n()
  const footer = useRef<HTMLElement>(null)
  const { rates, platformName, markDark } = useSiteContent()
  const chips = [
    t.cart.deliveryFrom.replace('%s', formatMoney(rates.from, lang)),
    t.cart.freeFrom.replace('%s', formatMoney(rates.freeFrom, lang)),
    t.cart.note,
  ]

  useLayoutEffect(() => {
    const el = footer.current
    if (!el || window.matchMedia(REDUCED_MOTION).matches || !('IntersectionObserver' in window)) {
      return
    }
    el.dataset.build = 'armed'
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        el.dataset.build = 'done'
        observer.disconnect()
      },
      { threshold: 0.2 },
    )
    observer.observe(el)
    return () => {
      observer.disconnect()
      delete el.dataset.build
    }
  }, [])

  return (
    <footer ref={footer} className="site-footer on-dark relative mt-20 text-sidebar-foreground">
      <div className="footer-envelope" aria-hidden="true">
        <div className="footer-flap" />
        <span className="footer-seal">
          <span className="footer-seal-face">
            <img src={markDark?.url ?? '/brand/aura-mark.svg'} alt="" width={479} height={542} />
          </span>
        </span>
      </div>
      <div className="relative mx-auto max-w-7xl px-5 pb-10 md:px-10">
        <FooterName />
        <div className="footer-step mt-10" style={{ '--s': 5 } as React.CSSProperties}>
          <FooterLinks />
        </div>
        <ul
          className="footer-step mt-8 flex flex-wrap items-center justify-center gap-2 sm:gap-3"
          style={{ '--s': 6 } as React.CSSProperties}
        >
          {chips.map((chip) => (
            <li key={chip} className="footer-chip">
              {chip}
            </li>
          ))}
        </ul>
        <ContactList className="footer-step mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm empty:hidden" />
      </div>
      <div className="footer-bar relative">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 text-sm md:px-10">
          <span dir="ltr" lang="en">
            &copy; {formatYear(new Date().getFullYear(), lang)} {platformName.en}
          </span>
          <BackToTop label={t.footer.top} />
        </div>
      </div>
    </footer>
  )
}
