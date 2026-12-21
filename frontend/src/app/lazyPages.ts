import { lazy } from 'react'

/* The home page ships with the app; every other page is fetched when it is first opened. */
export const AboutPage = lazy(() =>
  import('../pages/AboutPage').then((m) => ({ default: m.AboutPage })),
)
export const BuildPage = lazy(() =>
  import('../pages/BuildPage').then((m) => ({ default: m.BuildPage })),
)
export const CartPage = lazy(() =>
  import('../pages/CartPage').then((m) => ({ default: m.CartPage })),
)
export const CatalogPage = lazy(() =>
  import('../pages/CatalogPage').then((m) => ({ default: m.CatalogPage })),
)
export const ContactPage = lazy(() =>
  import('../pages/ContactPage').then((m) => ({ default: m.ContactPage })),
)
export const NotFoundPage = lazy(() =>
  import('../pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
)

/* The admin panel is one lazy chunk; this line is the only place the public app names it (see eslint.config.js). */
export const AdminApp = lazy(() => import('../admin/AdminApp'))
