import { LogOut, Menu, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { Dialog } from '../../components/ui/Dialog'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { cn } from '../../lib/cn'
import { useAuth } from '../auth/context'
import { useCan } from '../auth/useCan'
import { useIdleSignOut, WARN_BEFORE } from '../auth/useIdleSignOut'
import { t } from '../i18n'
import { NAV, type NavItem } from './nav'

const DESKTOP = '(min-width: 1024px)'
const FOCUSABLE = 'a[href], button:not(:disabled), [tabindex="0"]'

/** Side menu and top bar around every signed-in page. The side menu is a drawer on phones. */
export function AdminLayout() {
  const { user, signOut } = useAuth()
  const { pathname } = useLocation()
  const desktop = useMediaQuery(DESKTOP)
  // The page the drawer was opened on: a new page closes it without an effect.
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn === pathname
  const setOpen = (value: boolean) => setOpenOn(value ? pathname : null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const drawer = useRef<HTMLElement>(null)
  const { warning, stay } = useIdleSignOut(true, () => void signOut('idle'))

  // Growing to a desktop width closes it too.
  const drawerOpen = open && !desktop

  useEffect(() => {
    if (!drawerOpen) return
    const button = menuButton.current
    drawer.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenOn(null)
        return
      }
      if (event.key !== 'Tab' || !drawer.current) return
      const items = [...drawer.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      button?.focus()
    }
  }, [drawerOpen])

  return (
    <div className="min-h-[100dvh] lg:grid lg:grid-cols-[16rem_1fr] print:block print:min-h-0">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-card focus:px-4 focus:py-2.5 focus:text-sm"
      >
        {t.skip}
      </a>

      {drawerOpen && (
        <button
          type="button"
          aria-label={t.nav.close}
          tabIndex={-1}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 bg-foreground/50 lg:hidden"
        />
      )}

      <aside
        ref={drawer}
        id="admin-nav"
        inert={!desktop && !open}
        aria-label={t.nav.main}
        className={cn(
          'fixed inset-y-0 start-0 z-40 flex w-64 flex-col bg-primary text-primary-foreground',
          'transition-transform duration-200 motion-reduce:transition-none',
          'lg:sticky lg:top-0 lg:z-auto lg:h-[100dvh] print:hidden',
          // Off screen only below lg (the panel is right to left, but the drawer keeps working if that ever changes).
          !open && 'max-lg:ltr:-translate-x-full max-lg:rtl:translate-x-full',
        )}
      >
        <div className="flex items-center justify-between px-4 py-5">
          <div className="flex items-center gap-3">
            <img
              src="/brand/aura-mark-light.svg"
              alt=""
              width={32}
              height={32}
              className="size-8"
            />
            <div className="leading-tight">
              <p className="font-serif text-xl font-bold">{t.brand}</p>
              <p className="text-xs text-primary-foreground/75">{t.panel}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label={t.nav.close}
            onClick={() => setOpen(false)}
            className="grid size-11 place-items-center rounded-lg hover:bg-white/10 lg:hidden"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3" aria-label={t.nav.main}>
          {NAV.map((item) => (
            <NavEntry key={item.to} item={item} />
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex min-h-16 items-center gap-3 border-b border-border bg-card/95 px-4 backdrop-blur sm:px-6 print:hidden">
          <button
            ref={menuButton}
            type="button"
            aria-label={t.nav.open}
            aria-expanded={drawerOpen}
            aria-controls="admin-nav"
            onClick={() => setOpen(true)}
            className="grid size-11 place-items-center rounded-lg hover:bg-accent lg:hidden"
          >
            <Menu aria-hidden className="size-5" />
          </button>

          <div className="ms-auto flex items-center gap-3">
            <p className="hidden text-sm sm:block">
              <span className="text-muted-foreground">{t.top.signedInAs} </span>
              <span className="font-medium">{user?.name}</span>
            </p>
            {user && (
              <span className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
                {t.roles[user.role]}
              </span>
            )}
            <button
              type="button"
              onClick={() => void signOut()}
              className="admin-btn admin-btn-quiet"
            >
              <LogOut aria-hidden className="size-4 rtl:-scale-x-100" />
              {t.top.logout}
            </button>
          </div>
        </header>

        <main
          id="main"
          tabIndex={-1}
          inert={drawerOpen}
          className="flex-1 px-4 py-8 outline-none sm:px-8 print:p-0"
        >
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>

      <Dialog
        open={warning}
        title={t.idle.title}
        onClose={stay}
        actions={
          <>
            <button type="button" onClick={stay} className="admin-btn admin-btn-primary">
              {t.idle.stay}
            </button>
            <button
              type="button"
              onClick={() => void signOut('idle')}
              className="admin-btn admin-btn-quiet"
            >
              {t.idle.leave}
            </button>
          </>
        }
      >
        {t.idle.text(WARN_BEFORE / 60_000)}
      </Dialog>
    </div>
  )
}

function NavEntry({ item }: { item: NavItem }) {
  const allowed = useCan(item.roles)
  if (!allowed) return null
  const Icon = item.icon
  return (
    <NavLink to={item.to} end={item.end} className="admin-link">
      <Icon aria-hidden className="size-5 shrink-0" />
      {item.label}
    </NavLink>
  )
}
