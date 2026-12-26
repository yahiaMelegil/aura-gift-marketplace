import { ImageOff } from 'lucide-react'
import { catalogPictures } from '../../lib/catalogAssets'
import type { Product } from '../api/types'
import { t } from '../i18n'

/**
 * A box's picture in the panel: the first uploaded one, else the picture the site has built in, said so in
 * words. A box with neither shows a plain placeholder, never a broken image.
 */
export function ProductThumb({ product }: { product: Product }) {
  const uploaded = product.media.gallery[0]
  const builtIn = uploaded ? undefined : catalogPictures(product.slug)?.compact
  const src = uploaded?.url ?? builtIn

  return (
    <div className="flex w-28 flex-col items-center gap-1 text-center">
      {src ? (
        <img
          src={src}
          alt={t.products.pictureOf(product.name.ar)}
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
