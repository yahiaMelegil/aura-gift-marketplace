import { Link } from 'react-router'
import { t } from '../i18n'

export function ForbiddenPage() {
  return (
    <section aria-labelledby="forbidden-title" className="mx-auto max-w-md py-16 text-center">
      <h1 id="forbidden-title" className="font-serif text-3xl font-bold">
        {t.forbidden.title}
      </h1>
      <p className="mt-3 text-muted-foreground">{t.forbidden.text}</p>
      <Link to="/admin" className="admin-btn admin-btn-primary mt-6">
        {t.forbidden.back}
      </Link>
    </section>
  )
}
