import { ApiError } from '../api/client'
import { t } from '../i18n'

/** A screen that could not load its data: what happened, and a way to try again. */
export function LoadError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-4">
      <p className="text-sm text-destructive">
        {error instanceof ApiError ? error.message : t.errors.server}
      </p>
      <button type="button" className="admin-btn admin-btn-quiet mt-3" onClick={onRetry}>
        {t.unreachable.retry}
      </button>
    </div>
  )
}
