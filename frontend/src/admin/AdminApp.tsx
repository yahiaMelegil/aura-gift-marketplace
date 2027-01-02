// First: it must run before any admin schema is built.
import './zodConfig'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Outlet, Route, Routes } from 'react-router'
import './admin.css'
import { AuthProvider } from './auth/AuthProvider'
import { RequireAuth, RequireRole } from './auth/guards'
import { RefusalProvider } from './components/Refusal'
import { ToastProvider } from './components/Toast'
import { AdminLayout } from './layout/AdminLayout'
import { ADMIN_MARKER } from './marker'
import { AreaPage } from './pages/AreaPage'
import { AreasPage } from './pages/AreasPage'
import { InvoicePage } from './pages/InvoicePage'
import { OrderDetailsPage } from './pages/OrderDetailsPage'
import { OrdersPage } from './pages/OrdersPage'
import { BuilderListPage } from './pages/BuilderListPage'
import { BuilderPage } from './pages/BuilderPage'
import { DashboardPage } from './pages/DashboardPage'
import { CardNotePage } from './pages/CardNotePage'
import { CardNotesOrderPage } from './pages/CardNotesOrderPage'
import { CardNotesPage } from './pages/CardNotesPage'
import { HeroScenePage } from './pages/HeroScenePage'
import { HeroScenesPage } from './pages/HeroScenesPage'
import { PagePage } from './pages/PagePage'
import { PagesPage } from './pages/PagesPage'
import { SectionItemPage } from './pages/SectionItemPage'
import { SectionPage } from './pages/SectionPage'
import { LoginPage } from './pages/LoginPage'
import { MenuLinkPage } from './pages/MenuLinkPage'
import { MenusPage } from './pages/MenusPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { OccasionPage } from './pages/OccasionPage'
import { OccasionsPage } from './pages/OccasionsPage'
import { OrderPage } from './pages/OrderPage'
import { ProductPage } from './pages/ProductPage'
import { ProductsPage } from './pages/ProductsPage'
import { SettingsPage } from './pages/SettingsPage'
import { BUILDER_KINDS, builderRoles } from './resources/builder'
import { contentRoles } from './resources/content'
import { menuRoles } from './resources/menuLink'
import { areaRoles } from './resources/deliveryArea'
import { orderRoles } from './resources/order'
import { occasionRoles } from './resources/occasion'
import { productListRoles, productRoles } from './resources/product'
import { settingsRoles } from './resources/settings'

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
  // The panel's own cache: it dies with the panel and shares nothing with the public site.
  const [queries] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }),
  )

  return (
    <div data-admin-marker={ADMIN_MARKER}>
      <QueryClientProvider client={queries}>
        <ToastProvider>
          <AuthProvider>
            <RefusalProvider>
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
                  <Route
                    path="products"
                    element={
                      <RequireRole role={productListRoles}>
                        <ProductsPage />
                      </RequireRole>
                    }
                  />
                  <Route
                    path="products/order"
                    element={
                      <RequireRole role={productRoles}>
                        <OrderPage entity="products" />
                      </RequireRole>
                    }
                  />
                  <Route
                    path="products/new"
                    element={
                      <RequireRole role={productRoles}>
                        <ProductPage />
                      </RequireRole>
                    }
                  />
                  <Route
                    path="products/:id"
                    element={
                      <RequireRole role={productRoles}>
                        <ProductPage />
                      </RequireRole>
                    }
                  />
                  <Route
                    path="occasions"
                    element={
                      <RequireRole role={occasionRoles}>
                        <OccasionsPage />
                      </RequireRole>
                    }
                  />
                  <Route
                    path="occasions/order"
                    element={
                      <RequireRole role={occasionRoles}>
                        <OrderPage key="occasions" entity="occasions" />
                      </RequireRole>
                    }
                  />
                  <Route
                    path="occasions/new"
                    element={
                      <RequireRole role={occasionRoles}>
                        <OccasionPage />
                      </RequireRole>
                    }
                  />
                  <Route
                    path="occasions/:id"
                    element={
                      <RequireRole role={occasionRoles}>
                        <OccasionPage />
                      </RequireRole>
                    }
                  />
                  {BUILDER_KINDS.map((kind) => (
                    <Route
                      key={kind}
                      path={kind}
                      element={
                        <RequireRole role={builderRoles}>
                          <Outlet />
                        </RequireRole>
                      }
                    >
                      <Route index element={<BuilderListPage key={kind} kind={kind} />} />
                      <Route path="order" element={<OrderPage key={kind} entity={kind} />} />
                      <Route path="new" element={<BuilderPage key={kind} kind={kind} />} />
                      <Route path=":id" element={<BuilderPage key={kind} kind={kind} />} />
                    </Route>
                  ))}
                  <Route
                    element={
                      <RequireRole role={contentRoles}>
                        <Outlet />
                      </RequireRole>
                    }
                  >
                    <Route path="pages" element={<PagesPage />} />
                    <Route path="pages/:id" element={<PagePage />} />
                    <Route path="sections/:sectionId" element={<SectionPage />} />
                    <Route path="sections/:sectionId/items/new" element={<SectionItemPage />} />
                    <Route path="sections/:sectionId/items/:itemId" element={<SectionItemPage />} />
                    <Route path="hero-scenes" element={<HeroScenesPage />} />
                    <Route path="hero-scenes/:id" element={<HeroScenePage />} />
                    <Route path="card-notes" element={<CardNotesPage />} />
                    <Route path="card-notes/order" element={<CardNotesOrderPage />} />
                    <Route path="card-notes/new" element={<CardNotePage />} />
                    <Route path="card-notes/:id" element={<CardNotePage />} />
                  </Route>
                  <Route
                    element={
                      <RequireRole role={orderRoles}>
                        <Outlet />
                      </RequireRole>
                    }
                  >
                    <Route path="orders" element={<OrdersPage />} />
                    <Route path="orders/:id" element={<OrderDetailsPage />} />
                    <Route path="orders/:id/invoice" element={<InvoicePage />} />
                  </Route>
                  <Route
                    element={
                      <RequireRole role={areaRoles}>
                        <Outlet />
                      </RequireRole>
                    }
                  >
                    <Route path="delivery-areas" element={<AreasPage />} />
                    <Route
                      path="delivery-areas/order"
                      element={<OrderPage key="delivery-areas" entity="delivery-areas" />}
                    />
                    <Route path="delivery-areas/new" element={<AreaPage />} />
                    <Route path="delivery-areas/:id" element={<AreaPage />} />
                  </Route>
                  <Route
                    path="menus"
                    element={
                      <RequireRole role={menuRoles}>
                        <MenusPage />
                      </RequireRole>
                    }
                  />
                  <Route
                    path="menus/:id"
                    element={
                      <RequireRole role={menuRoles}>
                        <MenuLinkPage />
                      </RequireRole>
                    }
                  />
                  <Route
                    path="settings"
                    element={
                      <RequireRole role={settingsRoles}>
                        <SettingsPage />
                      </RequireRole>
                    }
                  />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </RefusalProvider>
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>
    </div>
  )
}
