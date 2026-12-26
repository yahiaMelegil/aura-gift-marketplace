import { ArrowRight } from 'lucide-react'
import { useEffect, useRef, type RefObject } from 'react'
import { NavLink } from 'react-router'
import { useSiteContent } from '../../hooks/useSiteContent'
import { useI18n } from '../../i18n/context'
import { cn } from '../../lib/cn'
import { Ribbon } from '../brand/Ribbon'
import { LanguageSwitcher } from './LanguageSwitcher'

const DESKTOP_QUERY = '(min-width: 1024px)'

/**
 * Full-height panel that slides in from the side of the menu button, over a dimmed page. The header
 * (with the toggle, now an X) stays above it. Focus stays inside panel and toggle; Escape or a click on
 * the dimmed page closes it; the page behind does not scroll.
 */
export function MobileMenu({
  onClose,
  toggle,
}: {
  onClose: (returnFocus: boolean) => void
  toggle: RefObject<HTMLButtonElement | null>
}) {
  const { lang, t } = useI18n()
  const { header } = useSiteContent()
  const dialog = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)

  useEffect(() => {
    close.current = onClose
  })

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialog.current?.querySelector<HTMLElement>('a[href]')?.focus()

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') return close.current(true)
      if (event.key !== 'Tab' || !dialog.current) return
      const focusable = [
        ...(toggle.current ? [toggle.current] : []),
        ...dialog.current.querySelectorAll<HTMLElement>('a[href], button'),
      ]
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
  }, [toggle])

  // The cart is not one of the managed links: it is always there.
  const links = [...header, { path: 'cart', key: 'cart', label: null } as const]

  return (
    <div className="lg:hidden">
      <div
        className="menu-scrim fixed inset-0 z-50 bg-foreground/45 backdrop-blur-[2px]"
        onClick={() => onClose(true)}
        aria-hidden="true"
      />
      <div
        ref={dialog}
        className="menu-panel fixed inset-y-0 end-0 z-[55] flex w-[min(88vw,26rem)] flex-col overflow-y-auto border-s border-secondary/70 bg-background pt-[var(--header-full)] text-foreground shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label={t.nav.menu}
      >
        <nav
          className="flex flex-1 flex-col justify-center gap-1 px-7 py-6"
          aria-label={t.nav.mobile}
        >
          {links.map((link, index) => (
            <div
              key={link.key}
              className="animate-in duration-700 fill-mode-both fade-in slide-in-from-bottom-4"
              style={{ animationDelay: `${60 * index + 120}ms` }}
            >
              <NavLink
                to={link.path ? `/${lang}/${link.path}` : `/${lang}`}
                end={link.path === ''}
                onClick={() => onClose(false)}
                className={({ isActive }) =>
                  cn(
                    'font-display flex min-h-14 items-center justify-between gap-4 border-b border-border py-3 text-3xl transition-colors duration-500 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring',
                    isActive ? 'text-primary' : 'text-foreground',
                  )
                }
              >
                {link.label?.[lang] ?? t.nav[link.key]}
                <ArrowRight
                  className="h-5 w-5 shrink-0 text-secondary rtl:rotate-180"
                  aria-hidden="true"
                />
              </NavLink>
            </div>
          ))}
        </nav>
        <div className="flex shrink-0 items-center justify-between border-t border-border px-7 py-6">
          <LanguageSwitcher />
          <Ribbon />
        </div>
      </div>
    </div>
  )
}
