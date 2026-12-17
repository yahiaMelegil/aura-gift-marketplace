import { ShoppingBag } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { useHeaderState } from '../../hooks/useHeaderState'
import { useI18n } from '../../i18n/context'
import { Logo } from '../brand/Logo'
import { CartBadge } from '../cart/CartBadge'
import { LanguageSwitcher } from './LanguageSwitcher'
import { MenuToggle } from './MenuToggle'
import { MobileMenu } from './MobileMenu'
import { NavLinks } from './NavLinks'

/**
 * The header is fixed (always visible) and sits in a slot that keeps the full height, so shrinking it on scroll never
 * moves the page. Transparent at the top, ivory with a thin champagne edge once the page scrolls.
 */
export function SiteHeader() {
  const { lang, t } = useI18n()
  const { key } = useLocation()
  const [open, setOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const { scrolled } = useHeaderState()

  // Any navigation closes the menu (state adjusted during render, not in an effect).
  const [seenKey, setSeenKey] = useState(key)
  if (seenKey !== key) {
    setSeenKey(key)
    setOpen(false)
  }

  const closeMenu = (returnFocus: boolean) => {
    setOpen(false)
    if (returnFocus) menuButton.current?.focus()
  }

  return (
    <>
      <div className="header-slot">
        <header className="site-header" data-scrolled={scrolled || open} data-menu={open}>
          <div className="header-inner mx-auto flex h-full max-w-7xl items-center justify-between gap-6 px-5 md:px-10">
            <Link
              to={`/${lang}`}
              aria-label={t.nav.home}
              className="header-logo shrink-0 rounded-sm transition-opacity duration-500 hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            >
              <Logo className="h-full" />
            </Link>
            <NavLinks />
            <div className="flex items-center gap-2">
              {/* A wrapper hides it on phones (the menu has its own): the link's own display would win. */}
              <span className="hidden sm:inline-flex">
                <LanguageSwitcher />
              </span>
              <Link
                to={`/${lang}/cart`}
                aria-label={t.nav.cart}
                className="relative inline-flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary transition-all duration-500 hover:bg-primary/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <ShoppingBag className="h-[18px] w-[18px]" aria-hidden="true" />
                <CartBadge />
              </Link>
              <MenuToggle
                ref={menuButton}
                open={open}
                onClick={() => (open ? closeMenu(false) : setOpen(true))}
              />
            </div>
          </div>
        </header>
      </div>
      {open && <MobileMenu onClose={closeMenu} toggle={menuButton} />}
    </>
  )
}
