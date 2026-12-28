import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { ApiError, RULE_CODES } from '../api/client'
import { t } from '../i18n'
import { ConfirmDialog } from './ConfirmDialog'
import { useToast } from './toastContext'

/** Asks in the shared dialog, then deletes. */
export function DeleteButton({
  name,
  text,
  conflict,
  onDelete,
  locked = false,
  describedBy,
  onRefused,
}: {
  name: string
  text: string
  /** What a 409 means for this kind of record. */
  conflict: string
  onDelete: () => Promise<unknown>
  locked?: boolean
  describedBy?: string
  /** Shows the reason in the shared dialog instead of a passing notice. */
  onRefused?: (error: ApiError) => void
}) {
  const toast = useToast()
  const [asking, setAsking] = useState(false)

  const remove = async () => {
    setAsking(false)
    try {
      await onDelete()
      toast.success(t.records.deleted(name))
    } catch (error) {
      if (!(error instanceof ApiError)) return toast.error(t.errors.server)
      if (onRefused) return onRefused(error)
      // A rule of the content has its own reason, written by the server.
      toast.error(
        error.status === 409 && !RULE_CODES.includes(error.code) ? conflict : error.message,
      )
    }
  }

  return (
    <>
      <button
        type="button"
        className="admin-btn admin-btn-quiet"
        aria-label={t.records.deleteOf(name)}
        aria-describedby={describedBy}
        disabled={locked}
        onClick={() => setAsking(true)}
      >
        <Trash2 aria-hidden className="size-4" />
        {t.records.delete}
      </button>
      <ConfirmDialog
        open={asking}
        title={t.records.deleteTitle(name)}
        confirmLabel={t.records.delete}
        onConfirm={() => void remove()}
        onCancel={() => setAsking(false)}
      >
        {text}
      </ConfirmDialog>
    </>
  )
}
