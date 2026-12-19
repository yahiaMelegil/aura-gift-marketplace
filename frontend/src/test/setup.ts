import '@testing-library/jest-dom/vitest'
import { afterEach, vi } from 'vitest'
import { cleanup, configure } from '@testing-library/react'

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

afterEach(() => {
  cleanup()
})
