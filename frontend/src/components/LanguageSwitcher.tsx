import { Link, useLocation } from 'react-router'
import { useI18n } from '../i18n/context'
import { savePreferredLang } from '../i18n/preference'

export function LanguageSwitcher() {
  const { lang, t } = useI18n()
  const { pathname, search, hash } = useLocation()
  const next = lang === 'ar' ? 'en' : 'ar'
  // Swap only the language segment and keep the rest of the address.
  const rest = pathname.split('/').slice(2).join('/')

  return (
    <Link
      to={{ pathname: rest ? `/${next}/${rest}` : `/${next}`, search, hash }}
      lang={next}
      onClick={() => savePreferredLang(next)}
      className="rounded-full border border-champagne px-4 py-1.5 text-sm text-burgundy hover:bg-champagne/20"
    >
      {t.switchLang}
    </Link>
  )
}
