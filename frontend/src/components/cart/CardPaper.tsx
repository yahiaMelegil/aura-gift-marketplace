import { builtInBuilder } from '../../content/builderContent'
import { useBuilderCatalog } from '../../hooks/useBuilderCatalog'
import { useI18n } from '../../i18n/context'
import type { CustomBox } from '../../lib/builder'

/**
 * The card message on the paper the buyer chose. The words are live text (the picture is only the
 * paper), and long messages wrap inside the paper.
 */
export function CardPaper({ card }: { card: CustomBox['card'] }) {
  const { lang, t } = useI18n()
  // A design hidden since the box was made falls back to the site's own, when it is one of them.
  const byId = (option: { id: string }) => option.id === card.id
  const style = useBuilderCatalog().cardStyles.find(byId) ?? builtInBuilder.cardStyles.find(byId)
  const dir = lang === 'ar' ? 'rtl' : 'ltr'
  const to = card.to.trim()
  const from = card.from.trim()
  const message = card.message.trim()
  if (!to && !from && !message) return null

  return (
    <div
      className="card-line mt-3 max-w-sm rounded-sm border border-secondary bg-cover bg-center px-5 py-4 text-base shadow-sm"
      style={{
        backgroundImage: style?.paper ? `url(${style.paper})` : undefined,
        backgroundColor: style?.bg,
        color: style?.fg,
      }}
    >
      {to && (
        <p dir={dir}>
          {t.build.to} <bdi>{to}</bdi>
        </p>
      )}
      {message && (
        <p dir="auto" className="my-3 text-center break-words whitespace-pre-wrap">
          {message}
        </p>
      )}
      {from && (
        <p dir={dir} className="text-end">
          <bdi>{from}</bdi>
        </p>
      )}
    </div>
  )
}
