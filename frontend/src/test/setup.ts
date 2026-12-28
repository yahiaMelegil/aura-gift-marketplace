import '@testing-library/jest-dom/vitest'
import { afterEach, vi } from 'vitest'
import { cleanup, configure } from '@testing-library/react'
import { queryClient } from '../app/queryClient'

// The first render of a lazy page compiles it: one second is not always enough for that.
configure({ asyncUtilTimeout: 5000 })

// jsdom implements neither of these.
window.scrollTo = vi.fn()
window.matchMedia = (query: string) =>
  ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }) as unknown as MediaQueryList

// No test talks to a real backend: the public content request never answers unless a test says so.
globalThis.fetch = vi.fn(() => new Promise<Response>(() => {}))

afterEach(() => {
  cleanup()
  const pages = ['home', 'catalog', 'builder', 'about', 'contact'].map((page) => `pages/${page}`)
  for (const key of ['site', 'products', 'occasions', 'builder', 'home', ...pages]) {
    queryClient.removeQueries({ queryKey: [key] })
    const store = `aura.${key === 'builder' ? 'builder-options' : key.replace('/', '-')}.v1`
    localStorage.removeItem(store)
    localStorage.removeItem(`${store}.at`)
  }
})
