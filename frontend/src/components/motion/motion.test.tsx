import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FINE_POINTER, REDUCED_MOTION } from '../../hooks/useMediaQuery'
import { BackToTop } from '../layout/BackToTop'
import { CustomCursor } from './CustomCursor'
import { Reveal } from './Reveal'

const originalMatchMedia = window.matchMedia

function matching(...queries: string[]) {
  window.matchMedia = (query) =>
    ({ ...originalMatchMedia(query), matches: queries.includes(query) }) as MediaQueryList
}

afterEach(() => {
  window.matchMedia = originalMatchMedia
  vi.unstubAllGlobals()
})

describe('custom cursor', () => {
  it.each([
    ['a fine pointer', [FINE_POINTER], true],
    ['a touch screen', [], false],
    ['reduced motion', [FINE_POINTER, REDUCED_MOTION], false],
  ])('with %s', (_, queries, shown) => {
    matching(...queries)
    const { container } = render(<CustomCursor />)

    expect(!!container.querySelector('.cursor')).toBe(shown)
  })
})

describe('Reveal', () => {
  // Places the element below the fold, where it would normally start hidden.
  function renderBelowTheFold() {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe() {}
        disconnect() {}
      },
    )
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      top: window.innerHeight * 2,
    } as DOMRect)
    render(<Reveal>content</Reveal>)
    return screen.getByText('content')
  }

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('hides what is below the fold until it scrolls into view', () => {
    expect(renderBelowTheFold()).toHaveAttribute('data-reveal', 'hidden')
  })

  it('shows everything when motion is reduced', () => {
    matching(REDUCED_MOTION)

    expect(renderBelowTheFold()).toHaveAttribute('data-reveal', 'shown')
  })
})

describe('back to top', () => {
  it.each([
    ['smoothly', [], 'smooth'],
    ['instantly with reduced motion', [REDUCED_MOTION], 'auto'],
  ])('scrolls up %s', async (_, queries, behavior) => {
    matching(...queries)
    render(<BackToTop label="Back to top" />)

    await userEvent.click(screen.getByRole('button', { name: 'Back to top' }))

    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior })
  })
})
