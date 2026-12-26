import { Link } from 'react-router'
import { useSiteContent } from '../../hooks/useSiteContent'
import { useI18n } from '../../i18n/context'

/** The footer navigation: a clean row, each link draws a champagne line on hover and focus. */
export function FooterLinks() {
  const { lang, t } = useI18n()
  const { footer } = useSiteContent()

  return (
    <nav aria-label={t.footer.nav}>
      <ul className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 sm:gap-x-6">
        {footer.map((link) => (
          <li key={link.key}>
            <Link to={`/${lang}/${link.path}`} className="footer-link">
              {link.label?.[lang] ?? t.nav[link.key]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
