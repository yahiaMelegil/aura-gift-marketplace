import type { BuilderState } from '../../hooks/useBuilder'
import { useI18n } from '../../i18n/context'
import { useFitText } from '../../hooks/useFitText'
import { cn } from '../../lib/cn'

/** Message size steps down with its length so 240 characters still fit the paper. Sizes are in cqw. */
function messageSize(length: number, compact: boolean) {
  const sizes = compact ? [7.5, 6.5, 6] : [6, 5.2, 4.7, 4.2]
  const steps = compact ? [60, 120] : [50, 110, 170]
  const index = steps.findIndex((max) => length <= max)
  return sizes[index === -1 ? sizes.length - 1 : index]
}

/**
 * The live text of the card: recipient on top, message in the middle, signature at the bottom.
 * Sizes use container units, so the parent must be a size container (`.card-frame`).
 */
export function CardText({
  builder,
  compact = false,
  scale = 1,
}: {
  builder: BuilderState
  compact?: boolean
  /** Bigger text where the text area is wider (the flat paper on phones). */
  scale?: number
}) {
  const { lang, t } = useI18n()
  const { draft } = builder
  const dir = lang === 'ar' ? 'rtl' : 'ltr'
  const recipient = draft.to.trim()
  const message = draft.message.trim()
  const from = draft.from.trim()
  const root = useFitText<HTMLDivElement>([recipient, message, from, lang, compact, scale])
  const size = (cqw: number) => `calc(${cqw * scale}cqw * var(--fit, 1))`

  return (
    <div
      ref={root}
      className="card-text flex h-full flex-col overflow-hidden"
      style={{ color: 'var(--card-ink)' }}
    >
      <p
        dir={dir}
        className={cn('card-line break-words', !recipient && 'opacity-60')}
        style={{ fontSize: size(compact ? 7.5 : 6.2) }}
      >
        {t.build.to} {recipient ? <bdi>{recipient}</bdi> : '...'}
      </p>
      <div className="flex flex-1 items-center justify-center py-[2cqw]">
        <p
          dir="auto"
          className={cn(
            'card-line w-full text-center break-words whitespace-pre-wrap',
            compact && 'line-clamp-3',
            !message && 'opacity-60',
          )}
          style={{ fontSize: size(messageSize(message.length, compact)) }}
        >
          {message || t.build.messagePh}
        </p>
      </div>
      <p
        dir={dir}
        className="card-line min-h-[1.5em] text-end break-words"
        style={{ fontSize: size(compact ? 7 : 5.4) }}
      >
        <bdi>{from}</bdi>
      </p>
    </div>
  )
}
