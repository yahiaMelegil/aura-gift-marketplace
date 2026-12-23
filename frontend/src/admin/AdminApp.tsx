// First: it must run before any admin schema is built.
import './zodConfig'
import { useEffect } from 'react'
import { Route, Routes } from 'react-router'
import './admin.css'
import { AuthProvider } from './auth/AuthProvider'
import { RequireAuth } from './auth/guards'
import { AdminLayout } from './layout/AdminLayout'
import { ADMIN_MARKER } from './marker'
import { DashboardPage } from './pages/DashboardPage'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'

/**
 * Settings of the whole page while the panel is open, put back when it closes: Arabic, right to left, no
 * grain, and a robots tag (the X-Robots-Tag header on /admin does the same from the server).
 */
function usePanelPage() {
  useEffect(() => {
    const html = document.documentElement
    const before = { lang: html.lang, dir: html.dir }
    html.lang = 'ar'
    html.dir = 'rtl'
    html.dataset.admin = ''
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'noindex, nofollow'
    document.head.append(robots)
    return () => {
      html.lang = before.lang
      html.dir = before.dir
      delete html.dataset.admin
      robots.remove()
    }
  }, [])
}

/** The one entry the public app loads, lazily, from app/lazyPages.ts. Mounted at /admin/*. */
export default function AdminApp() {
  usePanelPage()

  return (
    <div data-admin-marker={ADMIN_MARKER}>
      <AuthProvider>
        <Routes>
          <Route path="login" element={<LoginPage />} />
          <Route
            element={
              <RequireAuth>
                <AdminLayout />
              </RequireAuth>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </AuthProvider>
    </div>
  )
}
