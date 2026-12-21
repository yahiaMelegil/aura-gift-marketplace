import { useAuth } from '../auth/context'
import { t } from '../i18n'

/** The server did not answer while the stored token was being checked. */
export function Unreachable() {
  const { retry } = useAuth()
  return (
    <main className="grid min-h-[100dvh] place-items-center px-4">
      <section role="alert" className="max-w-sm text-center">
        <h1 className="font-serif text-2xl font-bold">{t.unreachable.title}</h1>
        <p className="mt-2 text-muted-foreground">{t.unreachable.text}</p>
        <button type="button" onClick={retry} className="admin-btn admin-btn-primary mt-5">
          {t.unreachable.retry}
        </button>
      </section>
    </main>
  )
}
