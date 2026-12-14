import type { RouteObject } from 'react-router'
import { LangLayout } from '../layouts/LangLayout'
import { HomePage } from '../pages/HomePage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { RootRedirect } from './RootRedirect'

export const routes: RouteObject[] = [
  { path: '/', Component: RootRedirect },
  {
    path: '/:lang',
    Component: LangLayout,
    children: [
      { index: true, Component: HomePage },
      { path: '*', Component: NotFoundPage },
    ],
  },
]
