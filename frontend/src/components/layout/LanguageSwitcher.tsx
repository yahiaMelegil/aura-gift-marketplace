import { Globe } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { useI18n } from '../../i18n/context'
import { savePreferredLang } from '../../i18n/preference'
import { cn } from '../../lib/cn'

export function LanguageSwitcher({ className }: { className?: string }) {
  const { lang, t } = useI18n()
  const { pathname, search, hash } = useLocation()
  const next = lang === 'ar' ? 'en' : 'ar'
  // Swap only the language segment and keep the rest of the address.
  const rest = pathname.split('/').slice(2).join('/')

  return (
    <Link
      to={{ pathname: rest ? `/${next}/${rest}` : `/${next}`, search, hash }}
      lang={next}
      aria-label={t.switchLangLabel}
      onClick={() => savePreferredLang(next)}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-secondary/60 px-3.5 py-1.5 text-sm font-medium text-foreground transition-all duration-500 hover:border-secondary hover:bg-primary/5 hover:text-primary',
        className,
      )}
    >
      <Globe className="h-3.5 w-3.5" aria-hidden="true" />
      {t.switchLang}
    </Link>
  )
}
