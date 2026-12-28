import { useSiteContent } from '../../hooks/useSiteContent'
import { useI18n } from '../../i18n/context'

/**
 * The name of the house: AURA in capitals (the Latin letters rise one after another), "أورا" under it,
 * then the line of the hero and a short description. The Arabic text is never split into pieces.
 */
export function FooterName() {
  const { lang, t } = useI18n()
  const { platformName, footerLead, heroTitle } = useSiteContent()

  return (
    <div className="footer-name">
      <p className="footer-aura" dir="ltr" lang="en">
        <span className="sr-only">{platformName.en}</span>
        <span aria-hidden="true" className="footer-aura-letters">
          {[...platformName.en].map((letter, index) => (
            <span
              key={index}
              className="footer-letter"
              style={{ '--i': index } as React.CSSProperties}
            >
              {letter === ' ' ? '\u00a0' : letter}
            </span>
          ))}
        </span>
      </p>
      <p className="footer-aura-ar" lang="ar">
        {platformName.ar}
      </p>
      <p className="footer-slogan" lang={lang}>
        <span>{heroTitle?.[lang] ?? t.hero.heading}</span>
      </p>
      <p className="footer-lead">{footerLead?.[lang] ?? t.footer.lead}</p>
    </div>
  )
}
