import { Check, Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Product } from '../../data/catalog'
import { useI18n } from '../../i18n/context'
import { addToCart } from '../../lib/cart'
import { cn } from '../../lib/cn'

/** `compact`: on phones only the icon shows (the label stays for screen readers), so it covers less of the picture. */
export function AddToCartButton({ product, compact }: { product: Product; compact?: boolean }) {
  const { lang, t } = useI18n()
  const [status, setStatus] = useState<'idle' | 'added' | 'failed'>('idle')
  const timer = useRef<number>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const add = () => {
    try {
      const { id, name, brand, price } = product
      const image = product.photos?.compact ?? (product.image || undefined)
      addToCart({ id, name, detail: brand, price, image })
      setStatus('added')
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setStatus('idle'), 1800)
    } catch {
      setStatus('failed')
    }
  }

  const label = !product.available
    ? t.catalog.unavailable
    : { idle: t.catalog.add, added: t.catalog.added, failed: t.catalog.saveFailed }[status]

  return (
    <button
      type="button"
      onClick={add}
      disabled={!product.available}
      aria-label={`${product.available ? t.catalog.add : t.catalog.unavailable}: ${product.name[lang]}`}
      className={cn(
        'btn btn-primary btn-sm quick-add shadow-luxe absolute end-3 bottom-3 z-[1] gap-2',
        compact &&
          product.available &&
          'max-sm:end-2 max-sm:bottom-2 max-sm:size-11 max-sm:justify-center max-sm:!p-0',
        // Said in words, also on phones: a greyed icon alone would not explain itself.
        !product.available && 'cursor-not-allowed opacity-80',
      )}
    >
      {!product.available ? null : status === 'added' ? (
        <Check key="done" className="animate-pop h-4 w-4" aria-hidden="true" />
      ) : (
        <Plus key="add" className="h-4 w-4" aria-hidden="true" />
      )}
      <span
        aria-live="polite"
        className={compact && product.available ? 'max-sm:sr-only' : undefined}
      >
        {label}
      </span>
    </button>
  )
}
