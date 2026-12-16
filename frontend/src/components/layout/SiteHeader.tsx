import { Menu, ShoppingBag } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { useI18n } from '../../i18n/context'
import { cn } from '../../lib/cn'
import { Logo } from '../brand/Logo'
import { CartBadge } from '../cart/CartBadge'
import { LanguageSwitcher } from './LanguageSwitcher'
import { MobileMenu } from './MobileMenu'
import { NAV_LINKS } from './navigation'

export function SiteHeader() {
  const { lang, t } = useI18n()
  const { key } = useLocation()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)

  // Any navigation closes the menu (state adjusted during render, not in an effect).
  const [seenKey, setSeenKey] = useState(key)
  if (seenKey !== key) {
    setSeenKey(key)
    setOpen(false)
  }

  // The header gains depth once the page scrolls.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const closeMenu = (returnFocus: boolean) => {
    setOpen(false)
    if (returnFocus) menuButton.current?.focus()
  }

  return (
    <>
      <header
        className="site-header sticky top-0 z-40 border-secondary/70 bg-background/85 text-primary backdrop-blur-md"
        data-scrolled={scrolled}
      >
        <div className="header-inner mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5 md:px-10">
          <Link
            to={`/${lang}`}
            aria-label={t.nav.home}
            className="shrink-0 transition-opacity duration-500 hover:opacity-85"
          >
            <Logo clear className="h-9 sm:h-[52px]" />
          </Link>
          <nav aria-label={t.nav.main} className="hidden items-center gap-8 lg:flex">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.label}
                to={link.path ? `/${lang}/${link.path}` : `/${lang}`}
                end={link.path === ''}
                className={({ isActive }) =>
                  cn(
                    'nav-link text-[15px] font-medium transition-colors duration-500 hover:text-primary',
                    isActive ? 'text-primary' : 'text-foreground',
                  )
                }
              >
                {t.nav[link.label]}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            {/* A wrapper hides it on phones (the menu has its own): the link's own display would win. */}
            <span className="hidden sm:inline-flex">
              <LanguageSwitcher />
            </span>
            <Link
              to={`/${lang}/cart`}
              aria-label={t.nav.cart}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary transition-all duration-500 hover:scale-105 hover:bg-primary/15"
            >
              <ShoppingBag className="h-[18px] w-[18px]" aria-hidden="true" />
              <CartBadge />
            </Link>
            <button
              ref={menuButton}
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-secondary/60 transition-colors duration-500 hover:bg-primary/10 lg:hidden"
              aria-label={t.nav.menu}
              aria-expanded={open}
              aria-haspopup="dialog"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>
      {open && <MobileMenu onClose={closeMenu} />}
    </>
  )
}
