import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { NavLink } from 'react-router'
import { useI18n } from '../../i18n/context'
import { cn } from '../../lib/cn'
import { LogoMark } from '../brand/Logo'
import { Ribbon } from '../brand/Ribbon'
import { LanguageSwitcher } from './LanguageSwitcher'
import { NAV_LINKS } from './navigation'

const DESKTOP_QUERY = '(min-width: 1024px)'

export function MobileMenu({ onClose }: { onClose: (returnFocus: boolean) => void }) {
  const { lang, t } = useI18n()
  const dialog = useRef<HTMLDivElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const close = useRef(onClose)

  useEffect(() => {
    close.current = onClose
  })

  // While open: focus moves in and stays in, Escape closes, the page behind does not scroll.
  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButton.current?.focus()

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') return close.current(true)
      if (event.key !== 'Tab' || !dialog.current) return
      const focusable = dialog.current.querySelectorAll<HTMLElement>('a[href], button')
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    // The menu is hidden on wide screens, so it must not keep the page locked there.
    const desktop = window.matchMedia(DESKTOP_QUERY)
    const onResize = () => {
      if (desktop.matches) close.current(false)
    }

    window.addEventListener('keydown', onKey)
    desktop.addEventListener('change', onResize)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKey)
      desktop.removeEventListener('change', onResize)
    }
  }, [])

  const links = [
    { path: '', label: 'home' } as const,
    ...NAV_LINKS,
    { path: 'cart', label: 'cart' } as const,
  ]

  return (
    <div
      ref={dialog}
      className="on-dark fixed inset-0 z-50 flex animate-in flex-col overflow-y-auto bg-[hsl(var(--sidebar))] text-sidebar-foreground duration-500 fade-in lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={t.nav.menu}
    >
      <div className="flex h-20 shrink-0 items-center justify-between px-5">
        <LogoMark className="h-9 w-9" />
        <button
          ref={closeButton}
          type="button"
          onClick={() => onClose(true)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-sidebar-border transition-colors hover:border-secondary"
          aria-label={t.nav.close}
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <nav
        className="flex flex-1 flex-col justify-center gap-1 px-8 py-6"
        aria-label={t.nav.mobile}
      >
        {links.map((link, index) => (
          <div
            key={link.label}
            className="animate-in duration-700 fill-mode-both fade-in slide-in-from-bottom-6"
            style={{ animationDelay: `${70 * index + 120}ms` }}
          >
            <NavLink
              to={link.path ? `/${lang}/${link.path}` : `/${lang}`}
              end={link.path === ''}
              onClick={() => onClose(false)}
              className={({ isActive }) =>
                cn(
                  'font-display flex items-baseline gap-4 border-b border-sidebar-border/60 py-3 text-4xl transition-colors duration-500 hover:text-secondary',
                  isActive ? 'text-secondary' : 'text-sidebar-foreground',
                )
              }
            >
              {t.nav[link.label]}
            </NavLink>
          </div>
        ))}
      </nav>
      <div className="flex shrink-0 items-center justify-between border-t border-sidebar-border px-8 py-6">
        <LanguageSwitcher className="border-sidebar-border" />
        <Ribbon />
      </div>
    </div>
  )
}
