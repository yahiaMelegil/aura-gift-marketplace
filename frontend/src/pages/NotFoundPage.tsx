import { Link } from 'react-router'
import { useDocumentTitle } from '../app/useDocumentTitle'
import { Ribbon } from '../components/brand/Ribbon'
import { useI18n } from '../i18n/context'
import { ar } from '../i18n/dictionaries/ar'
import { en } from '../i18n/dictionaries/en'

/** Shown in both languages, as in the design reference. */
export function NotFoundPage() {
  const { t } = useI18n()
  useDocumentTitle(t.notFound.title)

  return (
    <section className="relative mx-auto flex max-w-3xl flex-col items-center px-5 py-32 text-center">
      <p
        className="font-display gold-text text-[7rem] leading-none select-none md:text-[10rem]"
        aria-hidden="true"
      >
        404
      </p>
      <h1 lang="en" dir="ltr" className="font-display mt-6 text-4xl text-foreground md:text-5xl">
        {en.notFound.heading}
      </h1>
      <p lang="ar" dir="rtl" className="font-display mt-3 text-3xl text-primary">
        {ar.notFound.heading}
      </p>
      <Ribbon className="mx-auto mt-8" />
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <Link to="/en" lang="en" className="btn btn-primary">
          {en.notFound.back}
        </Link>
        <Link to="/ar" lang="ar" className="btn btn-outline">
          {ar.notFound.back}
        </Link>
      </div>
    </section>
  )
}
