import { Suspense } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { Navigate, Outlet, ScrollRestoration, useLocation, useParams } from 'react-router'
import { queryClient } from '../app/queryClient'
import { SiteFooter } from '../components/layout/SiteFooter'
import { SiteHeader } from '../components/layout/SiteHeader'
import { IntroCurtain } from '../components/motion/IntroCurtain'
import { ScrollProgress } from '../components/motion/ScrollProgress'
import { isLang } from '../i18n/config'
import { useI18n } from '../i18n/context'
import { I18nProvider } from '../i18n/I18nProvider'
import { readPreferredLang } from '../i18n/preference'

export function LangLayout() {
  const { lang } = useParams()

  if (!isLang(lang)) return <Navigate to={`/${readPreferredLang()}`} replace />

  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider lang={lang}>
        <Shell />
      </I18nProvider>
    </QueryClientProvider>
  )
}

function Shell() {
  const { t } = useI18n()
  const { pathname } = useLocation()

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[80] focus:rounded-full focus:bg-secondary focus:px-5 focus:py-2.5 focus:text-sm focus:text-secondary-foreground"
      >
        {t.nav.skip}
      </a>
      <IntroCurtain />
      <ScrollProgress />
      <SiteHeader />
      <main id="main" tabIndex={-1} className="flex-1 overflow-x-clip outline-none">
        {/* Remounts on each page to replay the entrance; header and footer stay put. */}
        <div key={pathname} className="page-enter">
          {/* Holds a screen of height while a page loads, so the footer does not jump. */}
          <Suspense fallback={<div className="min-h-[100dvh]" aria-busy="true" />}>
            <Outlet />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
      <ScrollRestoration />
    </div>
  )
}
