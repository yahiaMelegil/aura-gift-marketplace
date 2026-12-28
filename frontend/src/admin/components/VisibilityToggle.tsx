import { useState } from 'react'
import { cn } from '../../lib/cn'
import { ApiError } from '../api/client'
import { t } from '../i18n'
import { useToast } from './toastContext'

/** Shown or hidden, saved at once. It flips right away and flips back if the server refuses. */
export function VisibilityToggle({
  visible,
  label,
  onChange,
  words = { on: t.common.visible, off: t.common.hidden },
  name = t.common.visibilityOf(label),
  locked = false,
  describedBy,
  onRefused,
}: {
  visible: boolean
  /** What is being shown or hidden, for screen readers. */
  label: string
  onChange: (visible: boolean) => Promise<unknown>
  /** For a switch about something else than showing, such as availability. */
  words?: { on: string; off: string }
  name?: string
  /** It cannot be changed now; `describedBy` points at the reason. */
  locked?: boolean
  describedBy?: string
  /** Shows the reason in the shared dialog instead of a passing notice. */
  onRefused?: (error: ApiError) => void
}) {
  const toast = useToast()
  const [pending, setPending] = useState<boolean | null>(null)
  const shown = pending ?? visible

  const flip = async () => {
    setPending(!shown)
    try {
      await onChange(!shown)
    } catch (error) {
      if (onRefused && error instanceof ApiError) onRefused(error)
      else toast.error(error instanceof ApiError ? error.message : t.errors.server)
    } finally {
      setPending(null)
    }
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={shown}
      aria-label={name}
      aria-describedby={describedBy}
      disabled={locked || pending !== null}
      onClick={() => void flip()}
      className="inline-flex min-h-11 items-center gap-2 rounded-lg px-1 text-sm disabled:opacity-60"
    >
      <span
        aria-hidden="true"
        className={cn(
          'flex h-6 w-11 items-center rounded-full border p-0.5',
          shown ? 'justify-end border-primary bg-primary' : 'justify-start border-border bg-accent',
        )}
      >
        <span className="size-4.5 rounded-full bg-card shadow-sm" />
      </span>
      <span>{shown ? words.on : words.off}</span>
    </button>
  )
}
