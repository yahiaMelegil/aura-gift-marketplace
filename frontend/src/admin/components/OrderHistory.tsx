import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { formatDateTime } from '../../lib/format'
import { ApiError } from '../api/client'
import { addOrderNote } from '../api/orders'
import type { Order, OrderEntry } from '../api/types'
import { t } from '../i18n'
import { ORDERS_KEY } from '../resources/order'
import { useRefusal } from './refusalContext'
import { useToast } from './toastContext'

const words = t.orders

/** A change of status, a note (the status stays), or the order's arrival. */
function entryText({ from, to }: OrderEntry): string {
  if (from === null) return words.created
  if (from === to) return words.noteEntry
  return words.change(words.statuses[from], words.statuses[to])
}

/** What happened to the order, oldest first, and a field for one more internal note. */
export function OrderHistory({ order }: { order: Order }) {
  const client = useQueryClient()
  const toast = useToast()
  const refuse = useRefusal()
  const id = useId()
  const [note, setNote] = useState('')

  const add = useMutation({
    mutationFn: () => addOrderNote(order.id, note.trim()),
    onSuccess: (saved) => {
      client.setQueryData([...ORDERS_KEY, 'one', String(order.id)], saved)
      setNote('')
      toast.success(words.noteAdded)
    },
    onError: (error) => {
      if (error instanceof ApiError) refuse(error)
      else toast.error(t.errors.server)
    },
  })

  return (
    <>
      <ol className="space-y-3">
        {order.history.map((entry, index) => (
          <li key={index} className="border-s-2 border-secondary ps-3 text-sm">
            <p className="font-medium">{entryText(entry)}</p>
            <p className="text-xs text-muted-foreground">
              {formatDateTime(entry.at, 'ar')} · <bdi>{entry.user ?? words.system}</bdi>
            </p>
            {entry.note && (
              <p className="mt-1 wrap-anywhere whitespace-pre-wrap" dir="auto">
                {entry.note}
              </p>
            )}
          </li>
        ))}
      </ol>

      <form
        className="mt-5"
        onSubmit={(event) => {
          event.preventDefault()
          if (note.trim()) add.mutate()
        }}
      >
        <label htmlFor={id} className="mb-1 block text-sm font-medium">
          {words.addNote}
        </label>
        <textarea
          id={id}
          className="field min-h-20"
          dir="auto"
          maxLength={500}
          value={note}
          aria-describedby={`${id}-hint`}
          onChange={(event) => setNote(event.target.value)}
        />
        <p id={`${id}-hint`} className="mt-1 text-xs text-muted-foreground">
          {words.addNoteHint}
        </p>
        <button
          type="submit"
          className="admin-btn admin-btn-quiet mt-2"
          disabled={!note.trim() || add.isPending}
        >
          {words.saveNote}
        </button>
      </form>
    </>
  )
}
