import { Link } from 'react-router'
import { useDocumentTitle } from '../app/useDocumentTitle'
import { useI18n } from '../i18n/context'

export function NotFoundPage() {
  const { lang, t } = useI18n()
  useDocumentTitle(t.notFound.title)

  return (
    <section className="flex min-h-[70dvh] flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="font-display text-3xl text-burgundy">{t.notFound.heading}</h1>
      <Link to={`/${lang}`} className="underline underline-offset-4">
        {t.notFound.back}
      </Link>
    </section>
  )
}
