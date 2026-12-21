import { Link } from 'react-router'
import { t } from '../i18n'

export function NotFoundPage() {
  return (
    <section aria-labelledby="nf-title" className="mx-auto max-w-md py-16 text-center">
      <h1 id="nf-title" className="font-serif text-3xl font-bold">
        {t.notFound.title}
      </h1>
      <p className="mt-3 text-muted-foreground">{t.notFound.text}</p>
      <Link to="/admin" className="admin-btn admin-btn-primary mt-6">
        {t.forbidden.back}
      </Link>
    </section>
  )
}
