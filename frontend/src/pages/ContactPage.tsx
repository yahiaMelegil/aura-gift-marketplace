import { NotFoundPage } from '../app/lazyPages'
import { useDocumentHead } from '../app/useDocumentHead'
import { Ribbon } from '../components/brand/Ribbon'
import { ContactForm } from '../components/contact/ContactForm'
import { ContactList } from '../components/layout/ContactList'
import { usePageContent, usePageHidden } from '../hooks/usePageContent'
import { useSiteSettings } from '../hooks/useSiteSettings'
import { useI18n } from '../i18n/context'
import { cn } from '../lib/cn'

const ART = '/images/pages/contact'

export function ContactPage() {
  return usePageHidden('contact') ? <NotFoundPage /> : <Contact />
}

function Contact() {
  const { lang, t } = useI18n()
  const page = usePageContent('contact')
  const intro = page.sections.find((section) => section.key === 'intro')
  const picture = intro?.image
  const hasDetails = Object.values(useSiteSettings()).some(Boolean)
  useDocumentHead('contact', t.contact.pageTitle)

  return (
    <div
      className={cn(
        'mx-auto grid gap-8 px-5 pt-8 pb-16 md:px-10 lg:pt-10',
        intro ? 'max-w-7xl lg:grid-cols-2' : 'max-w-3xl',
      )}
    >
      <div>
        {page.title && (
          <h1 className="font-display text-4xl leading-tight font-bold text-primary sm:text-5xl lg:text-6xl">
            {page.title[lang]}
          </h1>
        )}
        {page.lead ? (
          <p className="mt-3 mb-6 text-lg leading-relaxed text-muted-foreground">
            {page.lead[lang]}
          </p>
        ) : (
          <div className="mb-6" />
        )}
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
      {intro && (
        <div className="relative aspect-[4/3] overflow-hidden rounded-3xl lg:aspect-auto">
          <img
            src={picture?.url ?? `${ART}/envelope.webp`}
            srcSet={
              picture
                ? picture.variants.map((size) => `${size.url} ${size.width}w`).join(', ')
                : `${ART}/envelope-560.webp 560w, ${ART}/envelope.webp 1120w`
            }
            sizes="(min-width: 1024px) 46vw, 100vw"
            width={1120}
            height={1120}
            alt={
              picture
                ? (picture.alt?.[lang] ?? intro.title?.[lang] ?? t.contact.title)
                : t.contact.envelopeAlt
            }
            fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>
      )}
    </div>
  )
}
