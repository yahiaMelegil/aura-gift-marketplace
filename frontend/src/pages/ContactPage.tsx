import { useDocumentTitle } from '../app/useDocumentTitle'
import { PageIntro } from '../components/brand/PageIntro'
import { Ribbon } from '../components/brand/Ribbon'
import { ContactForm } from '../components/contact/ContactForm'
import { ContactList } from '../components/layout/ContactList'
import { Reveal } from '../components/motion/Reveal'
import { useSiteSettings } from '../hooks/useSiteSettings'
import { useI18n } from '../i18n/context'

export function ContactPage() {
  const { t } = useI18n()
  const hasDetails = Object.values(useSiteSettings()).some(Boolean)
  useDocumentTitle(`${t.contact.pageTitle} | ${t.brand}`)

  return (
    <>
      <PageIntro eyebrow={t.contact.eyebrow} title={t.contact.title} lead={t.contact.lead} />
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-14 md:px-10 lg:grid-cols-12">
        <ContactForm />
        {/* Details come from the site settings; the card is hidden while they are empty. */}
        {hasDetails && (
          <Reveal as="aside" delay={150} className="lg:col-span-4 lg:col-start-9">
            <div className="shadow-luxe-sm rounded-sm border border-border bg-card p-8">
              <h2 className="font-display text-2xl">{t.contact.reach}</h2>
              <Ribbon className="mt-3" />
              <ContactList className="mt-6 space-y-4 text-sm text-muted-foreground" />
            </div>
          </Reveal>
        )}
      </div>
    </>
  )
}
