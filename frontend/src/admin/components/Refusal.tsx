import { useCallback, useState, type ReactNode } from 'react'
import { Dialog } from '../../components/ui/Dialog'
import { RULE_CODES, type ApiError } from '../api/client'
import { t } from '../i18n'
import { RefusalContext } from './refusalContext'

/** The server's reasons: its field messages, or its one message. */
function reasonsOf(error: ApiError): string[] {
  if (error.status === 409 && !RULE_CODES.includes(error.code)) return [t.refusal.stale]
  const fields = [...new Set(Object.values(error.errors).flat())]
  return fields.length ? fields : [error.message]
}

/** The one window for a refused action (409, 422 and the rest), so every screen says it the same way. */
export function RefusalProvider({ children }: { children: ReactNode }) {
  const [reasons, setReasons] = useState<string[]>([])
  const [open, setOpen] = useState(false)
  const refuse = useCallback((error: ApiError) => {
    // A lost session sends the reader to the sign-in page, which says so itself.
    if (error.status === 401) return
    setReasons(reasonsOf(error))
    setOpen(true)
  }, [])

  return (
    <RefusalContext.Provider value={refuse}>
      {children}
      <Dialog
        open={open}
        title={t.refusal.title}
        onClose={() => setOpen(false)}
        actions={
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            onClick={() => setOpen(false)}
          >
            {t.refusal.ok}
          </button>
        }
      >
        <ul className="space-y-1">
          {reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      </Dialog>
    </RefusalContext.Provider>
  )
}
