import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { ApiError } from '../api/client'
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
}: {
  name: string
  text: string
  /** What a 409 means for this kind of record. */
  conflict: string
  onDelete: () => Promise<unknown>
  locked?: boolean
  describedBy?: string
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
      // The last one on show has its own reason, written by the server.
      toast.error(error.status === 409 && error.code !== 'last_visible' ? conflict : error.message)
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
