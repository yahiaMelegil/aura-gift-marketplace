// A test helper, never hot reloaded.
/* eslint-disable react-refresh/only-export-components */
import { render } from '@testing-library/react'
import { createMemoryRouter, useParams } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { Hero } from '../components/home/hero/Hero'
import { builtInHome } from '../content/pageContent'
import { I18nProvider } from '../i18n/I18nProvider'

/**
 * Renders the hero alone. Rendering the whole app for it put every section, the header and the footer
 * in the page: each query had far more to search, and under a full parallel run tests ran out of time.
 */
function HeroAlone() {
  const { lang } = useParams()
  return (
    <I18nProvider lang={lang === 'ar' ? 'ar' : 'en'}>
      <Hero section={builtInHome().sections[0]} />
    </I18nProvider>
  )
}

export const renderHeroAt = (path = '/en') =>
  render(
    <RouterProvider
      router={createMemoryRouter([{ path: '/:lang', Component: HeroAlone }], {
        initialEntries: [path],
      })}
    />,
  )
