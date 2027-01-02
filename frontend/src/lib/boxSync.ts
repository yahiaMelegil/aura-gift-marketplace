/*
 * A custom box in the cart checked against what the server offers now. The server stays the reference: it
 * prices and checks every box again when the order is made.
 */
import type { BuilderCatalog } from '../content/builderContent'
import type { Bi, Product } from '../data/catalog'
import { pieceOrder, type BuilderDraft, type CustomBox } from './builder'
import type { CartLine } from './cart'

export type BoxChange =
  | { kind: 'removed'; line: string; box: Bi; pieces: Bi[] }
  | { kind: 'card'; line: string; box: Bi }
  | { kind: 'price'; line: string; box: Bi; from: number; to: number }

/** Why the box cannot be ordered as it is. */
export type BoxProblem = 'packaging' | 'under' | 'over'

export const boxOf = (line: CartLine) => {
  const box = line.custom ? (line.configuration as CustomBox | undefined) : undefined
  return box?.packaging && Array.isArray(box.items) && box.card ? box : undefined
}

/** The same rule as the server: the sum of slots x quantity is exactly the packaging's capacity. */
export function boxProblem(box: CustomBox, catalog: BuilderCatalog): BoxProblem | null {
  const pkg = catalog.packagings.find((option) => option.id === box.packaging.id)
  if (!pkg) return 'packaging'
  const slots = box.items.reduce(
    (sum, item) =>
      sum + (catalog.items.find((o) => o.id === item.id)?.slots ?? 0) * (item.qty ?? 1),
    0,
  )
  return slots === pkg.capacity ? null : slots < pkg.capacity ? 'under' : 'over'
}

/**
 * Takes out of the boxes the pieces no longer offered (hidden, deleted or sold out), replaces a card design
 * that is gone with the first one, and brings the prices up to date. `changes` is empty when nothing moved.
 */
export function syncBoxes(lines: CartLine[], catalog: BuilderCatalog) {
  const changes: BoxChange[] = []
  const next = lines.map((line) => {
    const box = boxOf(line)
    if (!box) return line

    const items: CustomBox['items'] = []
    const gone: Bi[] = []
    let total = 0
    for (const item of box.items) {
      const offered = catalog.items.find((o) => o.id === item.id && o.available)
      if (!offered) {
        gone.push(item.name)
        continue
      }
      items.push({ ...item, price: offered.price })
      total += offered.price * (item.qty ?? 1)
    }

    // A gone packaging keeps its last price until the buyer chooses another.
    const pkg = catalog.packagings.find((o) => o.id === box.packaging.id)
    const style = catalog.cardStyles.find((o) => o.id === box.card.id)
    const card = style ?? catalog.cardStyles[0]
    const packaging = { ...box.packaging, price: pkg?.price ?? box.packaging.price }
    total += packaging.price + card.price
    const priced = Math.round(total * 100) / 100

    const about = { line: line.id, box: line.name }
    if (gone.length) changes.push({ kind: 'removed', ...about, pieces: gone })
    if (!style) changes.push({ kind: 'card', ...about })
    if (priced !== line.price)
      changes.push({ kind: 'price', ...about, from: line.price, to: priced })
    if (!gone.length && style && priced === line.price) return line

    return {
      ...line,
      price: priced,
      configuration: {
        packaging,
        items,
        card: { ...box.card, id: card.id, name: card.name, price: card.price },
      } satisfies CustomBox,
    }
  })
  return { lines: next, changes }
}

/** Why a ready-made box cannot be ordered: not offered any more, or sold out. */
export type ProductProblem = 'gone' | 'soldOut'

export function productProblem(line: CartLine, products: Product[]): ProductProblem | null {
  if (line.custom) return null
  const product = products.find((box) => box.id === line.id)
  return !product ? 'gone' : product.available ? null : 'soldOut'
}

/**
 * Brings the prices of the ready-made boxes up to date. A box that is gone or sold out stays as it was: the page
 * says so on its line and the buyer removes it.
 */
export function syncProducts(lines: CartLine[], products: Product[]) {
  const changes: BoxChange[] = []
  const next = lines.map((line) => {
    const product = line.custom ? undefined : products.find((box) => box.id === line.id)
    if (!product || product.price === line.price) return line
    changes.push({
      kind: 'price',
      line: line.id,
      box: line.name,
      from: line.price,
      to: product.price,
    })
    return { ...line, price: product.price }
  })
  return { lines: next, changes }
}

/** The builder draft that opens a cart box for completing. */
export function draftFrom(line: CartLine, box: CustomBox, catalog: BuilderCatalog): BuilderDraft {
  const known = catalog.packagings.some((o) => o.id === box.packaging.id)
  const quantities = Object.fromEntries(box.items.map((item) => [item.id, item.qty ?? 1]))
  return {
    step: known ? 1 : 0,
    pkgId: known ? box.packaging.id : null,
    quantities,
    order: pieceOrder(undefined, quantities),
    styleId: box.card.id,
    to: box.card.to,
    from: box.card.from,
    message: box.card.message,
    addedLineId: null,
    replaces: line.id,
  }
}
