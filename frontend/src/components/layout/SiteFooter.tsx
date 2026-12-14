import { Link } from 'react-router'
import { useI18n } from '../../i18n/context'
import { Logo } from '../brand/Logo'
import { Ribbon } from '../brand/Ribbon'
import { BackToTop } from './BackToTop'
import { ContactList } from './ContactList'

const linkClass =
  'link-line text-sidebar-foreground/75 transition-colors duration-500 hover:text-secondary'

export function SiteFooter() {
  const { lang, t } = useI18n()
  const year = new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en', { useGrouping: false }).format(
    new Date().getFullYear(),
  )
  const columns = [
    {
      title: t.footer.shop,
      links: [
        ['gift-boxes', t.nav.boxes],
        ['build-your-box', t.nav.build],
        ['cart', t.nav.cart],
      ],
    },
    {
      title: t.footer.house,
      links: [
        ['about', t.nav.about],
        ['contact', t.nav.contact],
      ],
    },
  ]

  return (
    <footer className="on-dark relative mt-28 bg-[hsl(var(--sidebar))] text-sidebar-foreground">
      <div
        className="h-px bg-gradient-to-r from-transparent via-secondary/70 to-transparent"
        aria-hidden="true"
      />
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 md:grid-cols-12 md:px-10">
        <div className="md:col-span-5">
          <div className="shadow-luxe-sm inline-flex rounded-md bg-background px-4 py-3">
            <Logo className="h-10" />
          </div>
          <p className="font-display mt-7 max-w-xs text-2xl leading-snug text-sidebar-foreground/90">
            {t.footer.tagline}
          </p>
          <Ribbon className="mt-7" />
        </div>
        {columns.map((column) => (
          <div key={column.title} className="md:col-span-2">
            <h2 className="mb-5 text-sm text-secondary">{column.title}</h2>
            <ul className="space-y-3 text-sm">
              {column.links.map(([path, label]) => (
                <li key={path}>
                  <Link to={`/${lang}/${path}`} className={linkClass}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <ContactList className="space-y-4 text-sm text-sidebar-foreground/75 md:col-span-3" />
      </div>
      <div className="border-t border-sidebar-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-6 text-xs text-sidebar-foreground/60 md:flex-row md:items-center md:justify-between md:px-10">
          <span>
            &copy; {year} AURA. {t.footer.rights}
          </span>
          <span>{t.footer.phase}</span>
          <BackToTop label={t.footer.top} />
        </div>
      </div>
    </footer>
  )
}
