import { Link } from 'react-router'
import { useI18n } from '../../i18n/context'

const LINKS = [
  ['gift-boxes', 'boxes'],
  ['build-your-box', 'build'],
  ['about', 'about'],
  ['contact', 'contact'],
] as const

/** The footer navigation: a clean row, each link draws a champagne line on hover and focus. */
export function FooterLinks() {
  const { lang, t } = useI18n()

  return (
    <nav aria-label={t.footer.nav}>
      <ul className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 sm:gap-x-6">
        {LINKS.map(([path, label]) => (
          <li key={path}>
            <Link to={`/${lang}/${path}`} className="footer-link">
              {t.nav[label]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
