import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Dialog } from '../../components/ui/Dialog'
import { formatDateTime, formatNumber } from '../../lib/format'
import { ApiError } from '../api/client'
import { resendNotification } from '../api/orders'
import type { Order, OrderNotification } from '../api/types'
import { t } from '../i18n'
import { isStuck, ORDERS_KEY } from '../resources/order'
import { NotificationBadge } from './NotificationBadge'
import { useRefusal } from './refusalContext'
import { useToast } from './toastContext'

const words = t.orders.notify

/** Every try at telling the owner, newest first, and "send again". */
export function OrderNotifications({ order }: { order: Order }) {
  const client = useQueryClient()
  const toast = useToast()
  const refuse = useRefusal()
  const [open, setOpen] = useState(false)
  const key = [...ORDERS_KEY, 'one', String(order.id)]
  const tries = order.notifications.toReversed()
  const latest: OrderNotification | undefined = tries[0]
  const refresh = () => {
    void client.invalidateQueries({ queryKey: key })
    void client.invalidateQueries({ queryKey: [...ORDERS_KEY, 'list'] })
  }

  const send = useMutation({
    mutationFn: () => resendNotification(order.id),
    onSuccess: () => {
      refresh()
      toast.success(words.queued)
    },
    onError: (error) => {
      if (!(error instanceof ApiError)) return toast.error(t.errors.server)
      // Someone else sent it meanwhile: show the try that is waiting.
      if (error.status === 409) refresh()
      refuse(error)
    },
  })

  return (
    <>
      {latest ? (
        <ol className="space-y-3">
          {tries.map((entry, index) => (
            <li key={index} className="border-s-2 border-secondary ps-3 text-sm">
              <p className="flex flex-wrap items-center gap-2">
                <NotificationBadge status={entry.status} />
                {entry.channel && <span>{words.channels[entry.channel] ?? entry.channel}</span>}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {formatDateTime(entry.sent_at ?? entry.created_at, 'ar')} ·{' '}
                {words.attempts(formatNumber(entry.attempts, 'ar'))}
              </p>
              {entry.error && <p className="mt-1 text-destructive">{entry.error}</p>}
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted-foreground">{words.none}</p>
      )}

      {latest && isStuck(latest) && (
        <p role="status" className="mt-3 text-sm font-medium text-destructive">
          {words.stuck}
        </p>
      )}

      <button
        type="button"
        className="admin-btn admin-btn-quiet mt-4"
        disabled={send.isPending || latest?.status === 'pending'}
        onClick={() => setOpen(true)}
      >
        {latest ? words.resend : words.send}
      </button>

      <Dialog
        open={open}
        title={words.confirmTitle}
        onClose={() => setOpen(false)}
        actions={
          <>
            <button
              type="button"
              className="admin-btn admin-btn-quiet"
              onClick={() => setOpen(false)}
            >
              {t.orders.keep}
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              onClick={() => {
                setOpen(false)
                send.mutate()
              }}
            >
              {words.confirm}
            </button>
          </>
        }
      >
        <p>{words.confirmText}</p>
      </Dialog>
    </>
  )
}
