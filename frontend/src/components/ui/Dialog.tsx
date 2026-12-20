import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { REDUCED_MOTION, useMediaQuery } from '../../hooks/useMediaQuery'
import { Ribbon } from '../brand/Ribbon'

/** Matches the exit animation in ui.css. */
export const EXIT_MS = 200

const FOCUSABLE = 'a[href], button:not(:disabled), input, select, textarea, [tabindex="0"]'

/**
 * The one dialog of the site: every confirmation and notice goes through it, never the browser's own
 * boxes. It hangs on `body` (a transformed page wrapper would move it), keeps the focus inside,
 * closes on Esc or a click outside, and hands the focus back to where it was.
 * Put the safe action first: it takes the focus when the dialog opens.
 */
export function Dialog({
  open,
  title,
  children,
  actions,
  onClose,
}: {
  open: boolean
  title: string
  children: ReactNode
  actions: ReactNode
  onClose: () => void
}) {
  const id = useId()
  const panel = useRef<HTMLDivElement>(null)
  const reduced = useMediaQuery(REDUCED_MOTION)
  // It stays in the page for the length of its exit.
  const [mounted, setMounted] = useState(open)
  if (open && !mounted) setMounted(true)

  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  })

  useEffect(() => {
    if (open || !mounted) return
    const timer = window.setTimeout(() => setMounted(false), reduced ? 0 : EXIT_MS)
    return () => window.clearTimeout(timer)
  }, [open, mounted, reduced])

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const items = () => [...(panel.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])]
    items()[0]?.focus()

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        close.current()
        return
      }
      if (event.key !== 'Tab') return
      const list = items()
      const index = list.indexOf(document.activeElement as HTMLElement)
      const edge = event.shiftKey ? index <= 0 : index === -1 || index === list.length - 1
      if (!edge) return
      event.preventDefault()
      list[event.shiftKey ? list.length - 1 : 0]?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      previous?.focus()
    }
  }, [open])

  if (!mounted) return null

  return createPortal(
    <div className="dialog-layer" data-state={open ? 'open' : 'closing'}>
      <div className="dialog-scrim" onClick={onClose} aria-hidden="true" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-body`}
        className="dialog-panel shadow-luxe-lg rounded-lg border border-secondary/70 bg-card p-6 text-foreground sm:p-8"
      >
        <h2
          id={`${id}-title`}
          className="font-display text-2xl leading-snug font-bold text-primary"
        >
          {title}
        </h2>
        <Ribbon className="mt-3" />
        <div id={`${id}-body`} className="mt-3 leading-relaxed text-muted-foreground">
          {children}
        </div>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-end">
          {actions}
        </div>
      </div>
    </div>,
    document.body,
  )
}
