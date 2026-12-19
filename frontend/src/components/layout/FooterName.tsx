import { useI18n } from '../../i18n/context'

/**
 * The name of the house: AURA in capitals (the Latin letters rise one after another), "أورا" under it,
 * then the line of the hero and a short description. The Arabic text is never split into pieces.
 */
export function FooterName() {
  const { lang, t } = useI18n()

  return (
    <div className="footer-name">
      <p className="footer-aura" dir="ltr" lang="en">
        <span className="sr-only">AURA</span>
        <span aria-hidden="true" className="footer-aura-letters">
          {[...'AURA'].map((letter, index) => (
            <span
              key={index}
              className="footer-letter"
              style={{ '--i': index } as React.CSSProperties}
            >
              {letter}
            </span>
          ))}
        </span>
      </p>
      <p className="footer-aura-ar" lang="ar">
        أورا
      </p>
      <p className="footer-slogan" lang={lang}>
        <span>{t.hero.heading}</span>
      </p>
      <p className="footer-lead">{t.footer.lead}</p>
    </div>
  )
}
