import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { Dialog } from '../../components/ui/Dialog'
import { ApiError } from '../api/client'
import { moveOrder } from '../api/orders'
import type { Order } from '../api/types'
import { useCan } from '../auth/useCan'
import { t } from '../i18n'
import { movesOf, ORDERS_KEY, type Move } from '../resources/order'
import { useRefusal } from './refusalContext'
import { useToast } from './toastContext'

const words = t.orders

function labelOf({ kind, to }: Move): string {
  if (kind === 'back') return words.back_to(words.statuses[to])
  if (kind === 'reopen') return words.reopen(words.statuses[to])
  return words.forward[to]
}

/** The buttons that move an order along. Every change is confirmed; going backwards needs a reason. */
export function OrderStatusActions({ order }: { order: Order }) {
  const admin = useCan(['admin'])
  const client = useQueryClient()
  const toast = useToast()
  const refuse = useRefusal()
  const id = useId()
  const [move, setMove] = useState<Move | null>(null)
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const [missing, setMissing] = useState(false)
  const key = [...ORDERS_KEY, 'one', String(order.id)]
  const needsReason = move?.kind === 'back' || move?.kind === 'reopen'

  const change = useMutation({
    mutationFn: ({ to }: Move) => moveOrder(order.id, order.status, to, note.trim()),
    onSuccess: (saved) => {
      client.setQueryData(key, saved)
      void client.invalidateQueries({ queryKey: [...ORDERS_KEY, 'list'] })
      toast.success(words.moved(words.statuses[saved.status]))
    },
    onError: (error) => {
      if (!(error instanceof ApiError)) return toast.error(t.errors.server)
      // Someone else moved it: show what it is now, with the reason.
      if (error.status === 409) {
        void client.invalidateQueries({ queryKey: key })
        return refuse(new ApiError(409, 'stale_status', words.stale))
      }
      refuse(error)
    },
  })

  const moves = movesOf(order, admin)
  const ask = (next: Move) => {
    setMove(next)
    setNote('')
    setMissing(false)
    setOpen(true)
  }
  const confirm = () => {
    if (!move) return
    if (needsReason && !note.trim()) return setMissing(true)
    setOpen(false)
    change.mutate(move)
  }

  if (moves.length === 0) {
    return order.status === 'delivered' ? (
      <p className="text-sm text-muted-foreground">{words.closed}</p>
    ) : null
  }

  return (
    <>
      <div className="flex flex-wrap gap-3">
        {moves.map((next) => (
          <button
            key={next.kind}
            type="button"
            disabled={change.isPending}
            onClick={() => ask(next)}
            className={
              next.kind === 'forward' ? 'admin-btn admin-btn-primary' : 'admin-btn admin-btn-quiet'
            }
          >
            {labelOf(next)}
          </button>
        ))}
      </div>

      <Dialog
        open={open}
        title={move ? words.confirmTitle(words.statuses[move.to]) : ''}
        onClose={() => setOpen(false)}
        actions={
          <>
            <button
              type="button"
              className="admin-btn admin-btn-quiet"
              onClick={() => setOpen(false)}
            >
              {words.keep}
            </button>
            <button type="button" className="admin-btn admin-btn-primary" onClick={confirm}>
              {words.confirm}
            </button>
          </>
        }
      >
        {move?.kind === 'cancel' && <p>{words.cancelText}</p>}
        {needsReason && <p>{words.backText}</p>}
        <label htmlFor={id} className="mt-3 mb-1 block text-sm font-medium text-foreground">
          {needsReason ? words.reason : words.note}
        </label>
        <textarea
          id={id}
          className="field min-h-20"
          dir="auto"
          maxLength={500}
          value={note}
          required={needsReason}
          aria-invalid={missing}
          aria-describedby={missing ? `${id}-error` : undefined}
          onChange={(event) => {
            setNote(event.target.value)
            setMissing(false)
          }}
        />
        {missing && (
          <p id={`${id}-error`} role="alert" className="mt-1 text-sm text-destructive">
            {words.reasonRequired}
          </p>
        )}
      </Dialog>
    </>
  )
}
