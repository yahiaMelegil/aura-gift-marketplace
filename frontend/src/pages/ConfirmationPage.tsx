import { CheckCircle2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useDocumentTitle } from '../app/useDocumentTitle'
import { Ribbon } from '../components/brand/Ribbon'
import { DemoNotice } from '../components/cart/DemoNotice'
import { OrderSummary } from '../components/checkout/OrderSummary'
import { checkoutWords } from '../i18n/checkout'
import { useI18n } from '../i18n/context'
import { readReceipt } from '../lib/checkout'

export function ConfirmationPage() {
  const { lang, t } = useI18n()
  const words = checkoutWords[lang]
  const [receipt] = useState(readReceipt)
  useDocumentTitle(`${words.confirmed.title} | ${t.brand}`)

  return (
    <div className="mx-auto max-w-2xl px-5 pt-10 pb-16 text-center">
      {receipt && <CheckCircle2 className="mx-auto h-14 w-14 text-primary" aria-hidden="true" />}
      <h1 className="font-display mt-4 text-4xl font-bold text-primary sm:text-5xl">
        {receipt ? words.confirmed.title : words.confirmed.none}
      </h1>
      <Ribbon className="mx-auto mt-4" />
      {receipt && (
        <>
          <p className="mt-6 text-muted-foreground">{words.confirmed.number}</p>
          <p className="tabular text-2xl font-bold text-primary" dir="ltr">
            {receipt.number}
          </p>
          <p className="mt-3">{words.confirmed.keep}</p>
          <div className="on-dark shadow-luxe-lg mt-8 rounded-[0.35rem] bg-sidebar p-6 text-start text-sidebar-foreground sm:p-8">
            <OrderSummary quote={receipt.quote} words={words} />
          </div>
          <DemoNotice className="mt-5 justify-center" />
        </>
      )}
      <Link to={`/${lang}/gift-boxes`} className="btn btn-primary mt-8">
        {words.confirmed.shop}
      </Link>
    </div>
  )
}
