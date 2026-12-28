import { ImageOff, ImageUp, Trash2 } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import { ApiError } from '../api/client'
import type { MediaImage } from '../api/types'
import { t } from '../i18n'
import { ConfirmDialog } from './ConfirmDialog'
import { useToast } from './toastContext'

const TYPES = ['image/png', 'image/webp']
const MAX_BYTES = 8 * 1024 * 1024

/**
 * One picture: drop a file or choose one. It is sent at once (not with the form), with a preview and a
 * progress bar. The server has the last word on type and size.
 */
export function ImageUpload({
  label,
  hint,
  image,
  fallback,
  dark = false,
  types = TYPES,
  typeError = t.upload.type,
  onUpload,
  onRemove,
  onRefused,
}: {
  label: string
  /** The accepted formats and the smallest size. */
  hint: string
  image: MediaImage | null
  /** What the site shows while nothing is uploaded; none for a record the site has no picture of. */
  fallback?: string
  /** For a light picture, so it can be seen. */
  dark?: boolean
  /** The accepted file types, when they are not the identity's WebP and PNG. */
  types?: string[]
  typeError?: string
  onUpload: (file: File, onProgress: (percent: number) => void) => Promise<unknown>
  onRemove: (image: MediaImage) => Promise<unknown>
  /** Also shows a refused upload in the shared dialog. */
  onRefused?: (error: ApiError) => void
}) {
  const id = useId()
  const toast = useToast()
  const input = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [over, setOver] = useState(false)
  const [asking, setAsking] = useState(false)
  const busy = progress !== null

  useEffect(() => {
    if (!preview) return
    return () => URL.revokeObjectURL(preview)
  }, [preview])

  const send = async (file: File | undefined) => {
    if (!file || busy) return
    setError(null)
    if (!types.includes(file.type)) return setError(typeError)
    if (file.size > MAX_BYTES) return setError(t.upload.heavy)

    setPreview(URL.createObjectURL(file))
    setProgress(0)
    try {
      await onUpload(file, setProgress)
      toast.success(t.upload.done(label))
    } catch (failure) {
      if (failure instanceof ApiError) {
        setError(failure.errors.file?.[0] ?? failure.message)
        onRefused?.(failure)
      } else setError(t.errors.server)
    } finally {
      setPreview(null)
      setProgress(null)
    }
  }

  const remove = async () => {
    setAsking(false)
    if (!image) return
    setError(null)
    try {
      await onRemove(image)
      toast.success(t.upload.removed(label))
    } catch (failure) {
      toast.error(failure instanceof ApiError ? failure.message : t.errors.server)
    }
  }

  return (
    <div role="group" aria-labelledby={`${id}-label`} className="flex flex-col">
      <p id={`${id}-label`} className="mb-2 text-sm font-semibold">
        {label}
      </p>
      <div
        onDragOver={(event) => {
          event.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault()
          setOver(false)
          void send(event.dataTransfer.files[0])
        }}
        className={cn(
          'flex flex-1 flex-col items-center gap-3 rounded-xl border-2 border-dashed p-4 text-center',
          over ? 'border-primary bg-accent' : 'border-border bg-card',
        )}
      >
        <div
          className={cn(
            'grid h-32 w-full place-items-center rounded-lg p-3',
            dark ? 'bg-primary' : 'bg-background',
          )}
        >
          {(preview ?? image?.url ?? fallback) ? (
            <img
              src={preview ?? image?.url ?? fallback}
              alt={t.upload.current(label)}
              className="max-h-26 max-w-full object-contain"
            />
          ) : (
            <ImageOff aria-hidden className="size-8 text-muted-foreground" />
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          {image
            ? t.upload.size(image.width, image.height)
            : fallback
              ? t.upload.builtIn
              : t.upload.none}
        </p>

        {busy && (
          <progress
            className="w-full accent-[hsl(var(--primary))]"
            max={100}
            value={progress}
            aria-label={t.upload.sending(label)}
          />
        )}

        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            className="admin-btn admin-btn-quiet"
            disabled={busy}
            aria-label={`${t.upload.choose} ${label}`}
            onClick={() => input.current?.click()}
          >
            <ImageUp aria-hidden className="size-4" />
            {t.upload.choose}
          </button>
          {image && (
            <button
              type="button"
              className="admin-btn admin-btn-quiet"
              disabled={busy}
              aria-label={`${t.upload.remove} ${label}`}
              onClick={() => setAsking(true)}
            >
              <Trash2 aria-hidden className="size-4" />
              {t.upload.remove}
            </button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">{t.upload.drop}</p>
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
        <input
          ref={input}
          type="file"
          accept={types.join(',')}
          className="sr-only"
          tabIndex={-1}
          aria-label={t.upload.file(label)}
          aria-describedby={`${id}-hint`}
          onChange={(event) => {
            void send(event.target.files?.[0])
            // The same file can be chosen again after an error.
            event.target.value = ''
          }}
        />
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {error}
        </p>
      )}
      <ConfirmDialog
        open={asking}
        title={t.upload.removeTitle(label)}
        confirmLabel={t.upload.remove}
        onConfirm={() => void remove()}
        onCancel={() => setAsking(false)}
      >
        {fallback ? t.upload.removeText : t.upload.removeOnly}
      </ConfirmDialog>
    </div>
  )
}
