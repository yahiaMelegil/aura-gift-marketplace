import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'
import { Ribbon } from './Ribbon'

/**
 * Heading block of a home section, in the style of the redesigned pages: small label, bold burgundy
 * title, one short line and the champagne ribbon. `action` is a link placed on the far side.
 */
export function SectionHeading({
  eyebrow,
  title,
  lead,
  action,
  dark,
  className,
}: {
  eyebrow?: string
  title?: string
  lead?: string
  action?: ReactNode
  dark?: boolean
  className?: string
}) {
  return (
    <div className={cn('flex flex-wrap items-end justify-between gap-x-8 gap-y-4', className)}>
      <div className="max-w-2xl">
        {eyebrow && (
          <p className={cn('eyebrow eyebrow-line', dark && '!text-secondary')}>{eyebrow}</p>
        )}
        {title && (
          <h2
            className={cn(
              'font-display text-3xl leading-tight font-bold md:text-5xl',
              eyebrow && 'mt-4',
              dark ? 'text-sidebar-foreground' : 'text-primary',
            )}
          >
            {title}
          </h2>
        )}
        {lead && (
          <p
            className={cn(
              'mt-3 max-w-xl text-base leading-relaxed md:text-lg',
              dark ? 'text-sidebar-foreground/80' : 'text-muted-foreground',
            )}
          >
            {lead}
          </p>
        )}
        <Ribbon className="mt-5" />
      </div>
      {action}
    </div>
  )
}
