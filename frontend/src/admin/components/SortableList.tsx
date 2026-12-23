import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { cn } from '../../lib/cn'
import { t } from '../i18n'

/**
 * A list whose order can be changed by dragging, or with the up and down buttons (keyboard and touch).
 * It only reports the new order; saving it is the caller's job.
 */
export function SortableList<T>({
  items,
  getKey,
  getName,
  children,
  onReorder,
  disabled = false,
  label,
}: {
  items: T[]
  getKey: (item: T) => number
  getName: (item: T) => string
  children: (item: T) => ReactNode
  onReorder: (items: T[]) => void
  disabled?: boolean
  label: string
}) {
  const [dragged, setDragged] = useState<number | null>(null)
  const [announcement, setAnnouncement] = useState('')

  const move = (from: number, to: number) => {
    if (disabled || to < 0 || to >= items.length || from === to) return
    const next = [...items]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    setAnnouncement(t.sortable.moved(getName(item), to + 1, items.length))
    onReorder(next)
  }

  return (
    <>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      <ol aria-label={label} className="space-y-2">
        {items.map((item, index) => (
          <li
            key={getKey(item)}
            draggable={!disabled}
            onDragStart={() => setDragged(index)}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              if (dragged !== null) move(dragged, index)
              setDragged(null)
            }}
            onDragEnd={() => setDragged(null)}
            className={cn(
              'flex items-center gap-2 rounded-xl border border-border bg-card p-2',
              dragged === index && 'opacity-50',
            )}
          >
            <GripVertical aria-hidden className="size-5 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1">{children(item)}</div>
            <button
              type="button"
              aria-label={t.sortable.up(getName(item))}
              disabled={disabled || index === 0}
              onClick={() => move(index, index - 1)}
              className="grid size-11 place-items-center rounded-lg hover:bg-accent disabled:opacity-40"
            >
              <ArrowUp aria-hidden className="size-4" />
            </button>
            <button
              type="button"
              aria-label={t.sortable.down(getName(item))}
              disabled={disabled || index === items.length - 1}
              onClick={() => move(index, index + 1)}
              className="grid size-11 place-items-center rounded-lg hover:bg-accent disabled:opacity-40"
            >
              <ArrowDown aria-hidden className="size-4" />
            </button>
          </li>
        ))}
      </ol>
    </>
  )
}
