import type { RouteObject } from 'react-router'
import { LangLayout } from '../layouts/LangLayout'
import { BuildPage } from '../pages/BuildPage'
import { CatalogPage } from '../pages/CatalogPage'
import { HomePage } from '../pages/HomePage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { SectionPage } from '../pages/SectionPage'
import { RootRedirect } from './RootRedirect'

export const routes: RouteObject[] = [
  { path: '/', Component: RootRedirect },
  {
    path: '/:lang',
    Component: LangLayout,
    children: [
      { index: true, Component: HomePage },
      { path: 'gift-boxes', Component: CatalogPage },
      { path: 'build-your-box', Component: BuildPage },
      { path: 'cart', element: <SectionPage section="cart" /> },
      { path: 'about', element: <SectionPage section="about" /> },
      { path: 'contact', element: <SectionPage section="contact" /> },
      { path: '*', Component: NotFoundPage },
    ],
  },
]
