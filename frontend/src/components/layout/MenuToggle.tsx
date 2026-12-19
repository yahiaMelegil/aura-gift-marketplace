import { forwardRef } from 'react'
import { useI18n } from '../../i18n/context'

/** Three bars that turn into an X while the menu is open. */
export const MenuToggle = forwardRef<HTMLButtonElement, { open: boolean; onClick: () => void }>(
  function MenuToggle({ open, onClick }, ref) {
    const { t } = useI18n()

    return (
      <button
        ref={ref}
        type="button"
        onClick={onClick}
        className="menu-toggle inline-flex h-11 w-11 items-center justify-center rounded-full border border-secondary/60 transition-colors duration-500 hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:hidden"
        aria-label={open ? t.nav.close : t.nav.menu}
        aria-expanded={open}
        aria-haspopup="dialog"
        data-open={open}
      >
        <span className="menu-toggle-bars" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
      </button>
    )
  },
)
