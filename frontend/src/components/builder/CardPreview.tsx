import type { BuilderState } from '../../hooks/useBuilder'
import { useI18n } from '../../i18n/context'
import { cn } from '../../lib/cn'
import { Ribbon } from '../brand/Ribbon'

/** The small version repeats what the form already says, so it is hidden from screen readers. */
export function CardPreview({ builder, small }: { builder: BuilderState; small?: boolean }) {
  const { t } = useI18n()
  const { draft, style } = builder

  return (
    <div
      className={cn(
        'flex -rotate-[1.5deg] flex-col rounded-sm shadow-2xl shadow-primary/15 animate-in fade-in duration-500',
        small ? 'aspect-[5/3] p-5' : 'aspect-[5/6] p-8',
      )}
      style={{ background: style.bg, color: style.fg }}
      aria-hidden={small || undefined}
    >
      <p className={cn('font-display italic', small ? 'text-lg' : 'text-2xl')}>
        {draft.to ? `${t.build.to} ${draft.to}` : `${t.build.to}...`}
      </p>
      <p
        className={cn(
          'font-display flex-1 leading-relaxed break-words whitespace-pre-wrap opacity-90',
          small ? 'mt-2 line-clamp-3 text-sm' : 'mt-6 text-lg',
        )}
      >
        {draft.message || t.build.messagePh}
      </p>
      <p className={cn('font-display text-end italic', small ? 'text-sm' : 'text-lg')}>
        {draft.from}
      </p>
      {!small && <Ribbon className="mx-auto mt-4" />}
    </div>
  )
}
