import { useEffect, useState } from 'react'
import { useFreshBuilderCatalog } from '../../hooks/useBuilderCatalog'
import { useFreshProducts } from '../../hooks/useProducts'
import { useI18n } from '../../i18n/context'
import { syncBoxes, syncProducts, type BoxChange } from '../../lib/boxSync'
import { loadCart, saveCart } from '../../lib/cart'
import { formatMoney } from '../../lib/format'
import { Dialog } from '../ui/Dialog'

/** Brings the cart's boxes up to date once the server has answered, and says what changed. */
export function CartChanges({ lines }: { lines: unknown[] }) {
  const { lang, t } = useI18n()
  const catalog = useFreshBuilderCatalog()
  const products = useFreshProducts()
  const [changes, setChanges] = useState<BoxChange[]>([])
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!catalog && !products) return
    try {
      const saved = loadCart()
      const boxes = catalog ? syncBoxes(saved, catalog) : { lines: saved, changes: [] }
      const ready = products
        ? syncProducts(boxes.lines, products)
        : { lines: boxes.lines, changes: [] }
      const found = [...boxes.changes, ...ready.changes]
      if (!found.length) return
      saveCart(ready.lines)
      // The other answer may arrive while the first notice is still open: both are said.
      // eslint-disable-next-line react-hooks/set-state-in-effect -- what was just saved is shown once
      setChanges((shown) => (open ? [...shown, ...found] : found))
      setOpen(true)
    } catch {
      /* A damaged or unwritable cart is reported by the page; nothing is overwritten. */
    }
    // `open` only decides how the notice is put together; it must not run the check again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalog, products, lines])

  const sentence = (change: BoxChange) => {
    const box = change.box[lang]
    if (change.kind === 'card') return t.cart.cardChanged.replace('%box', box)
    if (change.kind === 'removed')
      return t.cart.removedPieces
        .replace('%box', box)
        .replace('%pieces', change.pieces.map((p) => p[lang]).join(lang === 'ar' ? '، ' : ', '))
    return t.cart.priceChanged
      .replace('%box', box)
      .replace('%from', formatMoney(change.from, lang))
      .replace('%to', formatMoney(change.to, lang))
  }

  return (
    <Dialog
      open={open}
      title={t.cart.changedTitle}
      onClose={() => setOpen(false)}
      actions={
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setOpen(false)}>
          {t.cart.changedOk}
        </button>
      }
    >
      <ul className="space-y-2 text-foreground">
        {changes.map((change) => (
          <li key={`${change.line}-${change.kind}`}>{sentence(change)}</li>
        ))}
      </ul>
      <p className="mt-3 text-sm">{t.cart.changedNote}</p>
    </Dialog>
  )
}
