import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { occasions } from '../../data/catalog'
import { I18nProvider } from '../../i18n/I18nProvider'
import { ar } from '../../i18n/dictionaries/ar'
import { en } from '../../i18n/dictionaries/en'
import { NOTE_MS, NoteTeaser } from './NoteTeaser'

const notes = Object.values(en.home.note.sets).flat()
const sets = en.home.note.sets

const renderNote = (lang: 'en' | 'ar' = 'en') =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter>
        <I18nProvider lang={lang}>
          <NoteTeaser />
        </I18nProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )

const layers = () => document.querySelector('.note-layers') as HTMLElement
/** The text of the note that is in front (the one leaving is hidden from assistive technology). */
const front = () => {
  const items = [...document.querySelectorAll<HTMLElement>('.note-layer:not([aria-hidden])')]
  return items.map((item) => item.textContent).join('|')
}
const wholeNote = (note: { to: string; text: string; from: string }) =>
  `${note.to}${note.text}${note.from}`
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))
const pressed = () =>
  screen
    .getAllByRole('button', { pressed: true })
    .map((button) => button.textContent)
    .join()
const reduceMotion = () =>
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('prefers-reduced-motion'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
const hideTab = (value: boolean) => {
  Object.defineProperty(document, 'hidden', { value, configurable: true })
  fireEvent(document, new Event('visibilitychange'))
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  hideTab(false)
})

describe('home note teaser', () => {
  it('shows the first note with names, and the chips come from the occasion data', async () => {
    renderNote()
    await wait(0)

    expect(front()).toBe(wholeNote(notes[0]))
    expect(notes[0].to).toMatch(/^To /)
    expect(notes[0].from).toBeTruthy()
    for (const occasion of occasions.filter((row) => row.showOnHome)) {
      expect(screen.getByRole('button', { name: occasion.name.en })).toBeInTheDocument()
    }
    expect(pressed()).toBe('Birthdays')
  })

  it('has a note with a name on both ends, two at least per occasion, in both languages', () => {
    for (const dictionary of [en, ar]) {
      for (const set of Object.values(dictionary.home.note.sets)) {
        expect(set.length).toBeGreaterThanOrEqual(2)
        for (const note of set) expect(note.to && note.text && note.from).toBeTruthy()
      }
    }
  })

  it('changes the note every 3 seconds, through all occasions, and the chip follows', async () => {
    renderNote()
    await wait(0)

    for (let i = 1; i < notes.length; i += 1) {
      await wait(NOTE_MS)
      expect(front()).toBe(wholeNote(notes[i]))
    }
    expect(pressed()).toBe('Thank you')
  })

  it('goes back to the first note after the last one, in the same way', async () => {
    renderNote()
    await wait(0)

    for (let i = 0; i < notes.length; i += 1) await wait(NOTE_MS)
    expect(front()).toBe(wholeNote(notes[0]))
    expect(pressed()).toBe('Birthdays')
    // Old and new are beside each other for a moment, then only the new one is left.
    expect(document.querySelectorAll('.note-layer')).toHaveLength(2)
    await wait(1100)
    expect(document.querySelectorAll('.note-layer')).toHaveLength(1)
  })

  it('jumps to the first note of a chosen occasion, then goes on every 3 seconds', async () => {
    renderNote()
    await wait(0)

    await wait(1500)
    fireEvent.click(screen.getByRole('button', { name: 'Graduation' }))
    expect(front()).toBe(wholeNote(sets.graduation[0]))
    expect(pressed()).toBe('Graduation')

    await wait(NOTE_MS - 100)
    expect(front()).toBe(wholeNote(sets.graduation[0]))
    await wait(200)
    expect(front()).toBe(wholeNote(sets.graduation[1]))
    await wait(NOTE_MS)
    expect(front()).toBe(wholeNote(sets['ramadan-eid'][0]))
  })

  it('does not wait for hover, focus or touch', async () => {
    renderNote()
    await wait(0)
    const section = document.querySelector('.note-teaser') as HTMLElement

    fireEvent.pointerEnter(section, { pointerType: 'mouse' })
    fireEvent.focus(screen.getByRole('button', { name: 'Graduation' }))
    fireEvent.pointerDown(section, { pointerType: 'touch' })
    await wait(NOTE_MS)

    expect(front()).toBe(wholeNote(notes[1]))
  })

  it('stops while the tab is hidden and starts a fresh wait on return, with no catching up', async () => {
    renderNote()
    await wait(0)

    hideTab(true)
    await wait(NOTE_MS * 5)
    expect(front()).toBe(wholeNote(notes[0]))

    hideTab(false)
    await wait(NOTE_MS - 100)
    expect(front()).toBe(wholeNote(notes[0]))
    await wait(200)
    expect(front()).toBe(wholeNote(notes[1]))
  })

  it('does not change by itself when motion is reduced, only by choosing an occasion', async () => {
    reduceMotion()
    renderNote()
    await wait(0)

    await wait(NOTE_MS * 4)
    expect(front()).toBe(wholeNote(notes[0]))
    expect(layers()).toHaveAttribute('aria-live', 'polite')

    fireEvent.click(screen.getByRole('button', { name: 'Thank you' }))
    expect(front()).toBe(wholeNote(sets['thank-you'][0]))
    expect(document.querySelectorAll('.note-layer')).toHaveLength(1)
  })

  it('is not announced on every change while it switches by itself, but the note is readable', async () => {
    renderNote()
    await wait(0)

    expect(layers()).toHaveAttribute('aria-live', 'off')
    expect(screen.getByText(notes[0].text)).toBeVisible()
    expect(screen.queryByRole('button', { name: /auto-switching/ })).toBeNull()
  })

  it('links to the builder and says the same in Arabic, with the chips from the data', async () => {
    const { unmount } = renderNote()
    expect(screen.getByRole('link', { name: /Write your note/ })).toHaveAttribute(
      'href',
      '/en/build-your-box',
    )
    unmount()

    renderNote('ar')
    await wait(0)
    expect(screen.getByRole('heading', { name: 'رسالة تشبه صاحبها' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /اكتب رسالتك/ })).toHaveAttribute(
      'href',
      '/ar/build-your-box',
    )
    expect(screen.getByRole('button', { name: 'عيد ميلاد' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('leaves no timer behind when it is removed', async () => {
    const { unmount } = renderNote()
    await wait(0)
    unmount()

    const spy = vi.spyOn(window, 'setTimeout')
    await wait(NOTE_MS * 3)
    expect(spy.mock.calls.filter(([, delay]) => delay === NOTE_MS)).toHaveLength(0)
  })
})
