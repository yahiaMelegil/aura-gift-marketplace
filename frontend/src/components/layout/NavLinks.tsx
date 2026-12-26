import { useLayoutEffect, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router'
import { useSiteContent } from '../../hooks/useSiteContent'
import { useI18n } from '../../i18n/context'
import { cn } from '../../lib/cn'

/** The main navigation. A champagne line slides under the current page instead of jumping. */
export function NavLinks() {
  const { lang, t } = useI18n()
  const { pathname } = useLocation()
  const { header } = useSiteContent()
  // The line is placed again when the words or their order change.
  const names = header.map((link) => link.label?.[lang] ?? t.nav[link.key]).join('|')
  const nav = useRef<HTMLElement>(null)
  const [mark, setMark] = useState<{ left: number; width: number } | null>(null)
  const [ready, setReady] = useState(false)

  useLayoutEffect(() => {
    const place = () => {
      const current = nav.current?.querySelector<HTMLElement>('a[aria-current="page"]')
      if (!current) return setMark(null)
      // The line sits under the words, not under the padding of the link.
      const pad = parseFloat(getComputedStyle(current).paddingLeft) || 0
      setMark({ left: current.offsetLeft + pad, width: current.offsetWidth - pad * 2 })
    }
    place()
    const frame = requestAnimationFrame(() => setReady(true))
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place)
    if (nav.current) observer?.observe(nav.current)
    document.fonts?.ready.then(place)
    return () => {
      cancelAnimationFrame(frame)
      observer?.disconnect()
    }
  }, [pathname, lang, names])

  return (
    <nav ref={nav} aria-label={t.nav.main} className="relative hidden items-center gap-1 lg:flex">
      {header.map((link) => (
        <NavLink
          key={link.key}
          to={link.path ? `/${lang}/${link.path}` : `/${lang}`}
          end={link.path === ''}
          className={({ isActive }) =>
            cn('nav-link', isActive ? 'text-primary' : 'text-foreground')
          }
        >
          {link.label?.[lang] ?? t.nav[link.key]}
        </NavLink>
      ))}
      <span
        aria-hidden="true"
        className="nav-mark"
        data-visible={!!mark}
        data-ready={ready}
        style={{ left: mark?.left ?? 0, width: mark?.width ?? 0 }}
      />
    </nav>
  )
}
