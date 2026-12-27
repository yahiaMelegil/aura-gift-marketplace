import { useState } from 'react'
import { addToCart, replaceCartLine } from '../lib/cart'
import {
  BUILDER_KEY,
  canOpenStep,
  emptyDraft,
  fitDraft,
  reorder,
  trimToCapacity,
  parseDraft,
  summarize,
  type BuilderDraft,
} from '../lib/builder'
import { useBuilderCatalog, useFreshBuilderCatalog } from './useBuilderCatalog'

function load() {
  try {
    const raw = localStorage.getItem(BUILDER_KEY)
    return { draft: raw === null ? emptyDraft() : parseDraft(JSON.parse(raw)), failed: false }
  } catch {
    return { draft: emptyDraft(), failed: true }
  }
}

/** The builder draft, saved on every change so it survives reloads and language switches. */
export function useBuilder() {
  const catalog = useBuilderCatalog()
  const fresh = useFreshBuilderCatalog() !== null
  const [{ draft: stored, failed }, setState] = useState(load)
  const { draft, dropped } = fitDraft(stored, catalog)
  const summary = summarize(draft, catalog)

  const save = (next: BuilderDraft) => {
    try {
      localStorage.setItem(BUILDER_KEY, JSON.stringify(next))
      setState({ draft: next, failed: false })
    } catch {
      setState({ draft: next, failed: true })
    }
  }
  // Any edit makes the box a new one, so it can be added to the cart again.
  const edit = (patch: Partial<BuilderDraft>) => save({ ...draft, ...patch, addedLineId: null })

  return {
    catalog,
    draft,
    failed,
    // Said, and saved, only when the server itself no longer offers the choice.
    dropped: fresh && dropped && !draft.addedLineId,
    acceptDropped: () => edit({}),
    ...summary,
    edit,
    setStep: (step: number) => {
      if (canOpenStep(draft, step, catalog)) save({ ...draft, step })
    },
    choosePackaging: (id: string) => {
      const pkg = catalog.packagings.find((option) => option.id === id)
      if (!pkg) return
      // The packaging step asks first when this takes pieces out.
      const { order, quantities } = trimToCapacity(draft.order, pkg.capacity, catalog)
      edit({ pkgId: id, order, quantities })
    },
    setQuantity: (id: string, qty: number) => {
      const item = catalog.items.find((option) => option.id === id)
      if (!item?.available || qty < 0) return
      const added = qty - (draft.quantities[id] ?? 0)
      if (added > 0 && added * item.slots > summary.remaining) return
      const quantities = { ...draft.quantities, [id]: qty }
      if (qty === 0) delete quantities[id]
      edit({ quantities, order: reorder(draft.order, id, added) })
    },
    addBox: () => {
      const { pkg, style, items, full, total } = summary
      if (!pkg || !full || draft.addedLineId) return
      // Not crypto.randomUUID: it is missing on plain http, e.g. a phone on the local network.
      const id = `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
      try {
        const line = {
          id,
          name: { ar: `صندوق مخصص - ${pkg.name.ar}`, en: `Custom box - ${pkg.name.en}` },
          price: total,
          custom: true,
          // An uploaded picture is kept with the line; the site's own are found by the packaging's slug.
          ...(pkg.image.startsWith('http') && { image: pkg.image }),
          configuration: {
            packaging: { id: pkg.id, name: pkg.name, price: pkg.price },
            items: items.map(({ id, name, price, qty }) => ({ id, name, price, qty })),
            card: {
              id: style.id,
              name: style.name,
              price: style.price,
              to: draft.to,
              from: draft.from,
              message: draft.message,
            },
          },
        }
        if (draft.replaces) replaceCartLine(draft.replaces, line)
        else addToCart(line)
      } catch {
        setState({ draft, failed: true })
        return
      }
      save({ ...draft, addedLineId: id, replaces: undefined })
    },
    reset: () => save(emptyDraft()),
  }
}

export type BuilderState = ReturnType<typeof useBuilder>
