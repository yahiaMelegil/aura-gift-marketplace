import { useState, type CSSProperties } from 'react'
import type { Product } from '../../data/catalog'
import { useI18n } from '../../i18n/context'
import { CATALOG_IMAGE, PRICE_TAG, boxPictures } from '../../lib/catalogAssets'
import { formatMoney } from '../../lib/format'
import { AddToCartButton } from '../cart/AddToCartButton'
import { ViewBoxLink } from './ViewBoxLink'

/** One ready-made box: picture, name, price on a tag, short text and the view link. */
export function GiftBoxCard({ product, priority }: { product: Product; priority?: boolean }) {
  const { lang } = useI18n()
  const [broken, setBroken] = useState(false)
  const pictures = boxPictures(product)
  const tag = { '--tag': `url(${PRICE_TAG})` } as CSSProperties

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[0.35rem] border border-border/80 bg-card">
      <div className="relative aspect-[4/3] bg-muted lg:aspect-[3/2]">
        {!broken && (pictures || product.image) && (
          <picture>
            {pictures && (
              <source
                media="(max-width: 767px)"
                srcSet={pictures.compact}
                width={CATALOG_IMAGE.compact.width}
                height={CATALOG_IMAGE.compact.height}
              />
            )}
            <img
              src={pictures?.photo ?? product.image}
              alt=""
              width={CATALOG_IMAGE.photo.width}
              height={CATALOG_IMAGE.photo.height}
              loading={priority ? 'eager' : 'lazy'}
              decoding="async"
              onError={() => setBroken(true)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          </picture>
        )}
        {product.tag && (
          <span className="absolute end-2 top-2 rounded-full bg-background/90 px-3 py-1 text-xs font-medium text-primary shadow-sm sm:end-3 sm:top-3 sm:text-sm">
            {product.tag[lang]}
          </span>
        )}
        <AddToCartButton product={product} compact />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3 sm:gap-3 sm:p-4">
        <h3 className="font-display text-xl leading-tight font-bold text-primary sm:text-2xl">
          {product.name[lang]}
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground max-sm:hidden">
          {product.description[lang]}
        </p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-2 pt-1">
          <ViewBoxLink name={product.name[lang]} />
          <p className="gift-price tabular" style={tag}>
            <bdi>{formatMoney(product.price, lang)}</bdi>
          </p>
        </div>
      </div>
    </article>
  )
}
