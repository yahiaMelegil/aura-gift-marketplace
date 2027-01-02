import type { CheckoutWords } from '../../i18n/checkout'
import { useI18n } from '../../i18n/context'
import type { Quote } from '../../lib/checkout'
import { formatMoney, formatNumber } from '../../lib/format'

/** The lines and totals as the server priced them. */
export function OrderSummary({ quote, words }: { quote: Quote; words: CheckoutWords }) {
  const { lang } = useI18n()
  const money = (agorot: number) => formatMoney(agorot / 100, lang)
  const fee = quote.delivery_fee_agorot

  return (
    <>
      <ul className="space-y-3">
        {quote.lines.map((line, index) => (
          <li key={index} className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 break-words">
              {line.type === 'custom_box'
                ? words.customBox.replace('%s', line.name[lang])
                : line.name[lang]}
              <span className="block text-sm opacity-80">
                {words.qty.replace('%s', formatNumber(line.qty, lang))}
              </span>
            </span>
            <bdi className="tabular">{money(line.line_total_agorot)}</bdi>
          </li>
        ))}
      </ul>
      <div className="my-5 h-px bg-summary-highlight/70" />
      <dl className="space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <dt>{words.subtotal}</dt>
          <dd className="tabular">
            <bdi>{money(quote.subtotal_agorot)}</bdi>
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt>{words.fee}</dt>
          <dd className={fee === 0 ? 'text-summary-highlight' : 'tabular'}>
            {fee === null ? words.feeUnknown : fee === 0 ? words.free : <bdi>{money(fee)}</bdi>}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 pt-2">
          <dt className="text-lg">{words.total}</dt>
          <dd
            key={quote.total_agorot}
            className="font-display tabular animate-price text-3xl text-summary-highlight"
          >
            <bdi>{money(quote.total_agorot)}</bdi>
          </dd>
        </div>
      </dl>
      <p className="mt-3 text-sm opacity-80">{words.cod}</p>
    </>
  )
}
