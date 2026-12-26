import { ImageOff } from 'lucide-react'
import type { BuilderOption } from '../api/types'
import { t } from '../i18n'
import type { Collection } from '../resources/builder'

/** The uploaded picture, else the site's own (said so in words), else a placeholder. */
export function OptionThumb({
  record,
  collection,
}: {
  record: BuilderOption
  collection: Collection
}) {
  const uploaded = record.media[collection.name]?.[0]
  const builtIn = uploaded ? undefined : collection.builtIn(record.slug)
  const src = uploaded?.url ?? builtIn

  return (
    <div className="flex w-28 flex-col items-center gap-1 text-center">
      {src ? (
        <img
          src={src}
          alt={t.products.pictureOf(record.name.ar)}
          className="size-16 rounded-lg border border-border object-cover"
        />
      ) : (
        <span className="grid size-16 place-items-center rounded-lg border border-dashed border-border bg-accent">
          <ImageOff aria-hidden className="size-5 text-muted-foreground" />
        </span>
      )}
      {!uploaded && (
        <span className="text-xs leading-snug text-muted-foreground">
          {builtIn ? t.products.builtIn : t.products.noPicture}
        </span>
      )}
    </div>
  )
}
