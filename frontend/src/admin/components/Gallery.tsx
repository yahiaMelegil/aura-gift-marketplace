import { ImageUp, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import { reorderPictures, uploadPicture } from '../api/catalog'
import { ApiError } from '../api/client'
import { deleteMedia } from '../api/settings'
import type { MediaImage } from '../api/types'
import { t } from '../i18n'
import { ConfirmDialog } from './ConfirmDialog'
import { SortableList } from './SortableList'
import { useToast } from './toastContext'

const TYPES = ['image/png', 'image/webp', 'image/jpeg']
const MAX_BYTES = 8 * 1024 * 1024

const reason = (failure: unknown) =>
  failure instanceof ApiError ? (failure.errors.file?.[0] ?? failure.message) : t.errors.server

/**
 * The pictures of one box: several can be dropped at once, they are sent one after another, and each is saved
 * as it arrives (not with the form). The first one is the main picture.
 */
export function Gallery({
  product,
  pictures,
  onChange,
}: {
  product: number
  pictures: MediaImage[]
  onChange: (change: (current: MediaImage[]) => MediaImage[]) => void
}) {
  const toast = useToast()
  const input = useRef<HTMLInputElement>(null)
  const [sending, setSending] = useState<{ name: string; percent: number } | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [over, setOver] = useState(false)
  const [removing, setRemoving] = useState<number | null>(null)
  const [ordering, setOrdering] = useState(false)

  const send = async (files: File[]) => {
    if (sending || files.length === 0) return
    setErrors([])
    const failed = (file: File, why: string) =>
      setErrors((all) => [...all, t.gallery.failed(file.name, why)])
    for (const file of files) {
      if (!TYPES.includes(file.type)) failed(file, t.gallery.type)
      else if (file.size > MAX_BYTES) failed(file, t.upload.heavy)
      else {
        setSending({ name: file.name, percent: 0 })
        try {
          const picture = await uploadPicture(product, file, (percent) =>
            setSending({ name: file.name, percent }),
          )
          onChange((current) => [...current, picture])
          toast.success(t.gallery.uploaded)
        } catch (failure) {
          failed(file, reason(failure))
        }
      }
    }
    setSending(null)
  }

  const reorder = async (next: MediaImage[]) => {
    const before = pictures
    setOrdering(true)
    onChange(() => next)
    try {
      await reorderPictures(
        product,
        next.map((picture) => picture.id),
      )
      toast.success(t.records.ordered)
    } catch (failure) {
      onChange(() => before)
      toast.error(reason(failure))
    } finally {
      setOrdering(false)
    }
  }

  const remove = async () => {
    const id = removing
    setRemoving(null)
    if (id === null) return
    try {
      await deleteMedia(id)
      onChange((current) => current.filter((picture) => picture.id !== id))
      toast.success(t.gallery.removed)
    } catch (failure) {
      toast.error(reason(failure))
    }
  }

  const number = (picture: MediaImage) => pictures.findIndex((p) => p.id === picture.id) + 1

  return (
    <>
      {pictures.length > 0 && (
        <div className="mb-4">
          <SortableList
            label={t.gallery.list}
            items={pictures}
            getKey={(picture) => picture.id}
            getName={(picture) => t.gallery.picture(number(picture))}
            disabled={ordering}
            onReorder={(next) => void reorder(next)}
          >
            {(picture) => (
              <div className="flex flex-wrap items-center gap-3">
                <img
                  src={picture.url}
                  alt={t.gallery.picture(number(picture))}
                  className="size-20 rounded-lg border border-border object-cover"
                />
                <span className="flex-1 text-sm">
                  {t.gallery.picture(number(picture))}
                  {number(picture) === 1 && ` (${t.gallery.main})`}
                </span>
                <button
                  type="button"
                  className="admin-btn admin-btn-quiet"
                  aria-label={t.gallery.remove(number(picture))}
                  onClick={() => setRemoving(picture.id)}
                >
                  <Trash2 aria-hidden className="size-4" />
                  {t.records.delete}
                </button>
              </div>
            )}
          </SortableList>
        </div>
      )}

      <div
        onDragOver={(event) => {
          event.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault()
          setOver(false)
          void send([...event.dataTransfer.files])
        }}
        className={cn(
          'flex flex-col items-center gap-3 rounded-xl border-2 border-dashed p-5 text-center',
          over ? 'border-primary bg-accent' : 'border-border bg-card',
        )}
      >
        <button
          type="button"
          className="admin-btn admin-btn-quiet"
          disabled={!!sending}
          onClick={() => input.current?.click()}
        >
          <ImageUp aria-hidden className="size-4" />
          {t.gallery.choose}
        </button>
        <p className="text-xs text-muted-foreground">{t.gallery.drop}</p>
        {sending && (
          <div className="w-full max-w-sm" role="status">
            <p className="mb-1 text-sm">{t.gallery.sending(sending.name)}</p>
            <progress
              className="w-full accent-[hsl(var(--primary))]"
              max={100}
              value={sending.percent}
              aria-label={t.gallery.sending(sending.name)}
            />
          </div>
        )}
        <input
          ref={input}
          type="file"
          multiple
          accept={TYPES.join(',')}
          className="sr-only"
          tabIndex={-1}
          aria-label={t.gallery.files}
          onChange={(event) => {
            void send([...(event.target.files ?? [])])
            event.target.value = ''
          }}
        />
      </div>
      {errors.length > 0 && (
        <ul role="alert" className="mt-2 space-y-1 text-sm text-destructive">
          {errors.map((message, index) => (
            <li key={index}>{message}</li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={removing !== null}
        title={t.gallery.removeTitle(pictures.findIndex((p) => p.id === removing) + 1)}
        confirmLabel={t.records.delete}
        onConfirm={() => void remove()}
        onCancel={() => setRemoving(null)}
      >
        {t.gallery.removeText}
      </ConfirmDialog>
    </>
  )
}
