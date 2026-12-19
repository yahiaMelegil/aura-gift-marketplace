import { useDocumentTitle } from '../app/useDocumentTitle'
import { Ribbon } from '../components/brand/Ribbon'
import { ContactForm } from '../components/contact/ContactForm'
import { ContactList } from '../components/layout/ContactList'
import { useSiteSettings } from '../hooks/useSiteSettings'
import { useI18n } from '../i18n/context'

const ART = '/images/pages/contact'

export function ContactPage() {
  const { t } = useI18n()
  const hasDetails = Object.values(useSiteSettings()).some(Boolean)
  useDocumentTitle(`${t.contact.pageTitle} | ${t.brand}`)

  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-5 pt-8 pb-16 md:px-10 lg:grid-cols-2 lg:pt-10">
      <div>
        <h1 className="font-display text-4xl leading-tight font-bold text-primary sm:text-5xl lg:text-6xl">
          {t.contact.title}
        </h1>
        <p className="mt-3 mb-6 text-lg leading-relaxed text-muted-foreground">{t.contact.lead}</p>
        <ContactForm />
        {/* Details come from the site settings; the card is hidden while they are empty. */}
        {hasDetails && (
          <aside className="mt-6 rounded-2xl border border-border bg-card p-6">
            <h2 className="font-display text-2xl font-bold text-primary">{t.contact.reach}</h2>
            <Ribbon className="mt-3" />
            <ContactList className="mt-4 space-y-2 text-sm text-muted-foreground" />
          </aside>
        )}
      </div>
      {/* On large screens the picture follows the height of the form column. */}
      <div className="relative aspect-[4/3] overflow-hidden rounded-3xl lg:aspect-auto">
        <img
          src={`${ART}/envelope.webp`}
          srcSet={`${ART}/envelope-560.webp 560w, ${ART}/envelope.webp 1120w`}
          sizes="(min-width: 1024px) 46vw, 100vw"
          width={1120}
          height={1120}
          alt={t.contact.envelopeAlt}
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover"
        />
      </div>
    </div>
  )
}
