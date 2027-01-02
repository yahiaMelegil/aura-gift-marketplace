import type { RouteObject } from 'react-router'
import { LangLayout } from '../layouts/LangLayout'
import { HomePage } from '../pages/HomePage'
import {
  AboutPage,
  BuildPage,
  CartPage,
  CatalogPage,
  CheckoutPage,
  ConfirmationPage,
  ContactPage,
  NotFoundPage,
} from './lazyPages'
import { AdminEntry } from './AdminEntry'
import { RootRedirect } from './RootRedirect'

export const routes: RouteObject[] = [
  { path: '/', Component: RootRedirect },
  { path: '/admin/*', Component: AdminEntry },
  {
    path: '/:lang',
    Component: LangLayout,
    children: [
      { index: true, Component: HomePage },
      { path: 'gift-boxes', Component: CatalogPage },
      { path: 'build-your-box', Component: BuildPage },
      { path: 'cart', Component: CartPage },
      { path: 'checkout', Component: CheckoutPage },
      { path: 'order-confirmed', Component: ConfirmationPage },
      { path: 'about', Component: AboutPage },
      { path: 'contact', Component: ContactPage },
      { path: '*', Component: NotFoundPage },
    ],
  },
]
