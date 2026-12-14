import { Check, Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Product } from '../../data/catalog'
import { useI18n } from '../../i18n/context'
import { addToCart } from '../../lib/cart'

export function AddToCartButton({ product }: { product: Product }) {
  const { lang, t } = useI18n()
  const [status, setStatus] = useState<'idle' | 'added' | 'failed'>('idle')
  const timer = useRef<number>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const add = () => {
    try {
      const { id, name, brand, price, image } = product
      addToCart({ id, name, detail: brand, price, image })
      setStatus('added')
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setStatus('idle'), 1800)
    } catch {
      setStatus('failed')
    }
  }

  const label = { idle: t.catalog.add, added: t.catalog.added, failed: t.catalog.saveFailed }[
    status
  ]

  return (
    <button
      type="button"
      onClick={add}
      aria-label={`${t.catalog.add}: ${product.name[lang]}`}
      className="btn btn-primary btn-sm quick-add shadow-luxe absolute end-3 bottom-3 z-[1] gap-2"
    >
      {status === 'added' ? (
        <Check key="done" className="animate-pop h-4 w-4" aria-hidden="true" />
      ) : (
        <Plus key="add" className="h-4 w-4" aria-hidden="true" />
      )}
      <span aria-live="polite">{label}</span>
    </button>
  )
}
