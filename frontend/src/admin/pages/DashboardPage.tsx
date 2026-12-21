import { LayoutDashboard } from 'lucide-react'
import { useAuth } from '../auth/context'
import { t } from '../i18n'
import { useAdminTitle } from '../layout/useAdminTitle'

/** Empty on purpose: each admin stage adds its own section here and in the side menu. */
export function DashboardPage() {
  const { user } = useAuth()
  useAdminTitle(t.dashboard.title)

  return (
    <>
      <h1 className="font-serif text-3xl font-bold">{t.dashboard.title}</h1>
      <p className="mt-1 text-muted-foreground">{t.dashboard.hello(user?.name ?? '')}</p>

      <section
        aria-labelledby="empty-title"
        className="mt-8 grid place-items-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-16 text-center"
      >
        <LayoutDashboard aria-hidden className="size-10 text-secondary" strokeWidth={1.5} />
        <h2 id="empty-title" className="mt-4 text-lg font-semibold">
          {t.dashboard.emptyTitle}
        </h2>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">{t.dashboard.emptyText}</p>
      </section>
    </>
  )
}
