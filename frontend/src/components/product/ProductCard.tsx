import type { Product } from '../../data/catalog'
import { useI18n } from '../../i18n/context'
import { boxPictures } from '../../lib/catalogAssets'
import { formatMoney } from '../../lib/format'
import { AddToCartButton } from '../cart/AddToCartButton'
import { Tilt } from '../motion/Tilt'

/** A box shown like an object: it tilts toward the pointer and carries a hanging price tag. */
export function ProductCard({ product }: { product: Product }) {
  const { lang } = useI18n()
  const photo = boxPictures(product)?.photo ?? product.image

  return (
    <article className="group flex flex-col">
      <div className="relative">
        <Tilt className="card-media relative aspect-[4/5] overflow-hidden rounded-[0.35rem] border border-border/80 bg-muted">
          {photo && (
            <img
              src={photo}
              alt={product.name[lang]}
              width={720}
              height={720}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-[1600ms] ease-[var(--ease-luxe)] group-hover:scale-[1.07]"
            />
          )}
          {product.tag && (
            <span className="shadow-luxe-sm absolute start-3 top-3 z-[1] rounded-full bg-background/90 px-3 py-1 text-xs text-primary backdrop-blur">
              {product.tag[lang]}
            </span>
          )}
          <AddToCartButton product={product} />
        </Tilt>
        <p className="price-tag shadow-luxe-sm absolute start-4 -bottom-4 z-10">
          <span className="tabular">{formatMoney(product.price, lang)}</span>
        </p>
      </div>
      <div className="mt-9">
        <h3 className="font-display text-2xl text-foreground transition-colors duration-500 group-hover:text-primary">
          {product.name[lang]}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {product.description[lang]}
        </p>
        {product.brand && (
          <p className="mt-3 text-xs tracking-wide text-muted-foreground/80">
            {product.brand[lang]}
          </p>
        )}
      </div>
    </article>
  )
}
