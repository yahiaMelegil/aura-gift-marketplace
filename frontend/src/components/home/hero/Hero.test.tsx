import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../../../app/routes'
import { clearHeroImageCache } from '../../../lib/heroImages'
import { settleIndex, stepSpring, TRAVEL } from './useCarousel'

/** Pictures decode at once; the carousel itself is what these tests are about. */
class FakeImage {
  sizes = ''
  srcset = ''
  src = ''
  decode() {
    return Promise.resolve()
  }
}

/** A frame clock the test drives by hand, so the spring can be followed step by step. */
const pending = new Map<number, FrameRequestCallback>()
let nextId = 0
let clock = 0
const frames = (count: number) =>
  act(async () => {
    for (let i = 0; i < count; i += 1) {
      const callbacks = [...pending.values()]
      pending.clear()
      clock += 1000 / 60
      callbacks.forEach((callback) => callback(clock))
    }
  })

const STAGE = 1000
const renderHome = async (path = '/en') => {
  const view = render(
    <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />,
  )
  await waitFor(() =>
    expect(document.querySelector('.hero-stage')).toHaveAttribute('data-ready', 'true'),
  )
  return view
}

const stage = () => document.querySelector('.hero-stage') as HTMLElement
const scene = () => document.querySelector('.hero-scene') as HTMLElement
const layers = () => [...scene().querySelectorAll<HTMLElement>('.hero-layer')]
const layer = (id: string) => scene().querySelector<HTMLElement>(`[data-occasion="${id}"]`)!
const opacity = (id: string) => Number(layer(id).style.opacity)
const shiftX = (id: string) =>
  Number(/translate3d\((-?[\d.]+)px/.exec(layer(id).style.transform)![1])
const radio = (name: string) => screen.getByRole('radio', { name })
const picture = (name: RegExp) => within(scene()).getByRole('img', { name })

beforeEach(() => {
  pending.clear()
  clock = 0
  clearHeroImageCache()
  sessionStorage.clear()
  vi.stubGlobal('Image', FakeImage)
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    pending.set(++nextId, callback)
    return nextId
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => pending.delete(id))
  // jsdom has no layout: give the hero frame a width.
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return this.classList.contains('hero-frame') ? STAGE : 400
  })
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('spring and drag rules', () => {
  it('settles on the target without ever overshooting it', () => {
    let state = { pos: 0, vel: 0 }
    let highest = 0
    for (let i = 0; i < 300; i += 1) {
      state = stepSpring(state.pos, state.vel, 2, 1 / 60)
      highest = Math.max(highest, state.pos)
    }
    expect(highest).toBeLessThanOrEqual(2)
    expect(state.pos).toBeCloseTo(2, 3)
  })

  it('keeps its speed when the target changes: the position never jumps', () => {
    let state = { pos: 0, vel: 0 }
    for (let i = 0; i < 12; i += 1) state = stepSpring(state.pos, state.vel, 1, 1 / 60)
    const before = state
    const after = stepSpring(before.pos, before.vel, 2, 1 / 60)
    const unchanged = stepSpring(before.pos, before.vel, 1, 1 / 60)
    expect(Math.abs(after.pos - unchanged.pos)).toBeLessThan(0.02)
    expect(Math.abs(after.pos - before.pos)).toBeLessThan(0.1)
    expect(after.vel).toBeGreaterThan(0)
  })

  it('snaps to the nearest scene, or the next one after a drag of more than 8% of the width', () => {
    expect(settleIndex(0, 0.3, 40, 1000, 3)).toBe(0)
    expect(settleIndex(0, 0.4, 56, 1000, 3)).toBe(0)
    expect(settleIndex(0, 0.1, 90, 1000, 3)).toBe(1) // short in position, but past 8% of the width
    expect(settleIndex(1, 0.6, -90, 1000, 3)).toBe(0)
    expect(settleIndex(0, 0, -300, 1000, 3)).toBe(0) // never before the first scene
    expect(settleIndex(2, 2, 300, 1000, 3)).toBe(2) // never past the last
  })
})

describe('hero carousel', () => {
  it('starts on the birthday scene, with the card message as text and in the alt', async () => {
    await renderHome()

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'A gift that feels like them.',
    )
    const group = screen.getByRole('group', { name: 'Choose a gift occasion' })
    expect(
      within(group)
        .getAllByRole('radio')
        .map((r) => (r as HTMLInputElement).value),
    ).toEqual(['birthday', 'thank-you', 'congratulations'])
    expect(radio('Birthday')).toBeChecked()
    expect(picture(/card that reads Happy birthday!/)).toHaveAttribute('width', '1672')
    expect(within(scene()).getByText('Happy birthday!')).toHaveAttribute('aria-hidden', 'true')
    // Three scenes, always mounted: only the one in front is visible and exposed.
    expect(layers().map((el) => el.dataset.occasion)).toEqual([
      'birthday',
      'thank-you',
      'congratulations',
    ])
    expect(opacity('birthday')).toBe(1)
    expect(opacity('thank-you')).toBe(0)
    expect(opacity('congratulations')).toBe(0)
    expect(layer('thank-you')).toHaveAttribute('aria-hidden', 'true')
  })

  it('waits for the three pictures to be decoded before it shows the hero', async () => {
    render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/en'] })} />)

    expect(stage()).toHaveAttribute('data-ready', 'false')
    await waitFor(() => expect(stage()).toHaveAttribute('data-ready', 'true'))
  })

  it('moves every scene from one position, without adding or removing anything', async () => {
    await renderHome()
    const before = layers()

    await userEvent.click(radio('Thank you'))
    expect(radio('Thank you')).toBeChecked()
    await frames(1)
    // On its way: the old scene is fading out, the new one is fading in, nothing has been swapped.
    expect(opacity('birthday')).toBeLessThan(1)
    expect(opacity('thank-you')).toBeGreaterThan(0)
    expect(opacity('thank-you')).toBeLessThan(1)
    expect(layers()).toEqual(before)

    await frames(180)
    expect(opacity('thank-you')).toBe(1)
    expect(opacity('birthday')).toBe(0)
    expect(layers()).toEqual(before)
    expect(picture(/Thank-you gift preview/)).toBeInTheDocument()
    expect(within(scene()).getByText('Thank you from the heart')).toBeInTheDocument()
    expect(pending.size).toBe(0) // the loop stops at rest
  })

  it('applies the scene formulas: distance, scale, fade and text depth', async () => {
    await renderHome()
    const next = layer('thank-you')
    // At rest on birthday, thank-you is one scene away (d = 1), in the reading direction.
    expect(shiftX('thank-you')).toBeCloseTo((TRAVEL - 0.06) * STAGE, 1)
    expect(next.style.transform).toContain('rotate(7deg)')
    expect(next.style.transform).toContain('scale(0.88)')
    const text = next.querySelector<HTMLElement>('.hero-msg')!
    expect(text.style.translate).toMatch(/^28%/)
    expect(shiftX('birthday')).toBe(0)
  })

  it('comes from the end of the line: the other way round in Arabic', async () => {
    document.documentElement.dir = 'rtl'
    try {
      await renderHome('/ar')
      expect(shiftX('thank-you')).toBeLessThan(0)
      expect(layer('thank-you').style.transform).toContain('rotate(-7deg)')
    } finally {
      document.documentElement.dir = 'ltr'
    }
  })

  it('changes the target only when a new choice is made mid-motion: no jump', async () => {
    await renderHome()

    await userEvent.click(radio('Thank you'))
    await frames(8)
    const moving = shiftX('thank-you')
    await userEvent.click(radio('Congratulations'))
    await frames(1)

    expect(Math.abs(shiftX('thank-you') - moving)).toBeLessThan(0.08 * STAGE)
    await frames(240)
    expect(opacity('congratulations')).toBe(1)
    expect(opacity('thank-you')).toBe(0)
    expect(radio('Congratulations')).toBeChecked()
  })

  it('snaps to the nearest scene when a drag is released, and selects it', async () => {
    await renderHome()
    const dragStage = stage()

    fireEvent.pointerDown(dragStage, { pointerId: 1, button: 0, clientX: 500, clientY: 100 })
    fireEvent.pointerMove(dragStage, { pointerId: 1, clientX: 400, clientY: 100 })
    expect(dragStage).toHaveAttribute('data-dragging', 'true')
    // 100px of a 700px unit: the scenes follow the pointer directly.
    expect(shiftX('thank-you')).toBeGreaterThan((TRAVEL - 0.06) * STAGE - 105)
    fireEvent.pointerUp(dragStage, { pointerId: 1, clientX: 400, clientY: 100 })
    expect(dragStage).not.toHaveAttribute('data-dragging')

    await frames(240)
    expect(radio('Thank you')).toBeChecked()
    expect(opacity('thank-you')).toBe(1)
  })

  it('does not start a drag from a link or a tag', async () => {
    await renderHome()
    const link = screen.getByRole('link', { name: 'Start building your box' })

    fireEvent.pointerDown(link, { pointerId: 1, button: 0, clientX: 500 })
    fireEvent.pointerMove(stage(), { pointerId: 1, clientX: 100 })

    expect(stage()).not.toHaveAttribute('data-dragging')
    expect(opacity('birthday')).toBe(1)
  })

  it('works with the keyboard and keeps the focus on the radio', async () => {
    await renderHome()

    radio('Birthday').focus()
    await userEvent.keyboard('{ArrowRight}')

    expect(radio('Thank you')).toBeChecked()
    expect(radio('Thank you')).toHaveFocus()
  })

  it('remembers the occasion, also in the other language', async () => {
    const first = await renderHome('/en')
    await userEvent.click(radio('Congratulations'))
    first.unmount()

    await renderHome('/ar')

    expect(radio('تهنئة')).toBeChecked()
    expect(within(scene()).getByRole('img', { name: /معاينة هدية تهنئة/ })).toBeInTheDocument()
    expect(within(scene()).getByText('مبارك هذا الإنجاز')).toBeInTheDocument()
  })

  it('links to the builder and to the ready boxes', async () => {
    await renderHome()

    expect(screen.getByRole('link', { name: 'Start building your box' })).toHaveAttribute(
      'href',
      '/en/build-your-box',
    )
    expect(screen.getByRole('link', { name: 'Browse ready-to-gift boxes' })).toHaveAttribute(
      'href',
      '/en/gift-boxes',
    )
  })

  it('moves at once, with no spring, when motion is reduced', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    await renderHome()
    expect(stage()).toHaveAttribute('data-draggable', 'false')

    await userEvent.click(radio('Thank you'))

    await waitFor(() => expect(opacity('thank-you')).toBe(1))
    expect(opacity('birthday')).toBe(0)
    // The header's nav line asks for one frame of its own; after that no loop is left running.
    await frames(2)
    expect(pending.size).toBe(0)
  })

  it('shows the two small scenes as decoration with real captions and no controls', async () => {
    await renderHome()

    const sides = document.querySelector('.hero-sides') as HTMLElement
    expect(within(sides).getByText('Pick the pieces')).toBeInTheDocument()
    expect(within(sides).getByText('Write your message')).toBeInTheDocument()
    const pictures = sides.querySelectorAll('img')
    expect(pictures).toHaveLength(2)
    pictures.forEach((picture) => {
      expect(picture).toHaveAttribute('alt', '')
      expect(picture).toHaveAttribute('aria-hidden', 'true')
    })
    expect(within(sides).queryByRole('link')).not.toBeInTheDocument()
    expect(within(sides).queryByRole('button')).not.toBeInTheDocument()
  })

  it('says the same in Arabic and keeps the tags a real radio group with decorative icons', async () => {
    await renderHome('/ar')

    expect(screen.getByText('تختار القطع')).toBeInTheDocument()
    expect(screen.getByText('تكتب الرسالة')).toBeInTheDocument()
    const group = screen.getByRole('group', { name: 'اختر مناسبة الهدية' })
    expect(within(group).getAllByRole('radio')).toHaveLength(3)
    group.querySelectorAll('.hero-tag-icon').forEach((icon) => {
      expect(icon).toHaveAttribute('alt', '')
      expect(icon).toHaveAttribute('aria-hidden', 'true')
    })
  })
})
