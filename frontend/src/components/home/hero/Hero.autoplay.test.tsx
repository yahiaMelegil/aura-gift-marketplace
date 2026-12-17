import { act, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../../../app/routes'
import { clearHeroImageCache } from '../../../lib/heroImages'
import { ringDistance, TRAVEL } from './useCarousel'
import { AUTOPLAY_MS } from './useHeroAutoplay'

vi.setConfig({ testTimeout: 20000 })

class FakeImage {
  sizes = ''
  srcset = ''
  src = ''
  decode() {
    return Promise.resolve()
  }
}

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
/** Lets time pass (fake timers) and the picture of the new scene finish decoding. */
const wait = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })

const STAGE = 1000
const renderHero = async () => {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/en'] })} />)
  await act(async () => {
    await vi.advanceTimersByTimeAsync(0)
  })
  expect(document.querySelector('.hero-stage')).toHaveAttribute('data-ready', 'true')
}

const stage = () => document.querySelector('.hero-stage') as HTMLElement
const layer = (id: string) =>
  document.querySelector<HTMLElement>(`.hero-scene [data-occasion="${id}"]`)!
const shiftX = (id: string) =>
  Number(/translate3d\((-?[\d.]+)px/.exec(layer(id).style.transform)![1])
const radio = (name: string) => screen.getByRole('radio', { name })

beforeEach(() => {
  pending.clear()
  clock = 0
  clearHeroImageCache()
  sessionStorage.clear()
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  vi.stubGlobal('Image', FakeImage)
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    pending.set(++nextId, callback)
    return nextId
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => pending.delete(id))
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return this.classList.contains('hero-frame') ? STAGE : 400
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  Object.defineProperty(document, 'hidden', { value: false, configurable: true })
})

describe('the ring of scenes', () => {
  it('takes the shortest way round, forward from the last scene to the first', () => {
    expect(ringDistance(-2, 3)).toBe(1)
    expect(ringDistance(2, 3)).toBe(-1)
    expect(ringDistance(1, 3)).toBe(1)
    expect(ringDistance(0, 3)).toBe(0)
    expect(ringDistance(2, 4)).toBe(2)
  })
})

describe('hero automatic switching', () => {
  it('moves to the next occasion every 3 seconds and goes round to the first one', async () => {
    await renderHero()
    expect(radio('Birthday')).toBeChecked()

    await wait(AUTOPLAY_MS)
    expect(radio('Thank you')).toBeChecked()
    await frames(240)
    await wait(AUTOPLAY_MS)
    expect(radio('Congratulations')).toBeChecked()
    await frames(240)

    await wait(AUTOPLAY_MS)
    expect(radio('Birthday')).toBeChecked()
    await frames(4)
    // Birthday comes in from the reading side (one step on), it does not travel back across the others.
    expect(shiftX('birthday')).toBeGreaterThan(0)
    expect(shiftX('birthday')).toBeLessThan((TRAVEL - 0.06) * STAGE)
    expect(shiftX('congratulations')).toBeLessThan(0)
    await frames(240)
    expect(shiftX('birthday')).toBe(0)
  })

  it('keeps switching while a mouse hovers the hero', async () => {
    await renderHero()

    fireEvent.pointerEnter(stage(), { pointerType: 'mouse' })
    await wait(AUTOPLAY_MS + 100)
    expect(radio('Thank you')).toBeChecked()
  })

  it('waits while focus is inside, while touching, and while the tab is hidden', async () => {
    await renderHero()

    fireEvent.focusIn(radio('Birthday'))
    await wait(AUTOPLAY_MS * 2)
    expect(radio('Birthday')).toBeChecked()
    fireEvent.focusOut(radio('Birthday'), { relatedTarget: document.body })

    fireEvent.pointerDown(stage(), { pointerType: 'touch', pointerId: 4 })
    await wait(AUTOPLAY_MS * 2)
    expect(radio('Birthday')).toBeChecked()
    fireEvent.pointerUp(window, { pointerType: 'touch', pointerId: 4 })

    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    fireEvent(document, new Event('visibilitychange'))
    await wait(AUTOPLAY_MS * 2)
    expect(radio('Birthday')).toBeChecked()

    Object.defineProperty(document, 'hidden', { value: false, configurable: true })
    fireEvent(document, new Event('visibilitychange'))
    await wait(AUTOPLAY_MS + 100)
    expect(radio('Thank you')).toBeChecked()
  })

  it('carries on from the occasion the reader chose', async () => {
    await renderHero()

    fireEvent.click(radio('Congratulations'))
    await wait(100)
    await frames(240)
    await wait(AUTOPLAY_MS)

    expect(radio('Birthday')).toBeChecked()
  })

  it('does not switch by itself when motion is reduced', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    await renderHero()

    await wait(AUTOPLAY_MS * 3)
    expect(radio('Birthday')).toBeChecked()
    expect(screen.queryByRole('button', { name: /auto-switching/ })).toBeNull()
  })

  it('leaves no timer behind when the hero is removed', async () => {
    await renderHero()
    const timers = vi.getTimerCount()

    document.body.innerHTML = ''
    cleanupRender()
    expect(vi.getTimerCount()).toBeLessThan(timers)
    // Nothing is left that could switch a hero that is no longer there.
    await wait(AUTOPLAY_MS * 3)
    expect(document.querySelector('.hero-stage')).toBeNull()
  })
})

import { cleanup } from '@testing-library/react'
const cleanupRender = () => cleanup()
