import type { ReactNode } from 'react'
import { Dialog } from '../../components/ui/Dialog'
import { t } from '../i18n'

/** A question before something that cannot be undone. The safe answer comes first and takes the focus. */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = t.common.cancel,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  children: ReactNode
  confirmLabel: string
  cancelLabel?: string
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <Dialog
      open={open}
      title={title}
      onClose={onCancel}
      actions={
        <>
          <button type="button" onClick={onCancel} className="admin-btn admin-btn-quiet">
            {cancelLabel}
          </button>
          <button type="button" onClick={onConfirm} className="admin-btn admin-btn-primary">
            {confirmLabel}
          </button>
        </>
      }
    >
      {children}
    </Dialog>
  )
}
