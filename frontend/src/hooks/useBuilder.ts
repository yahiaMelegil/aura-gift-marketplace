import { useState } from 'react'
import { boxItems, packagings } from '../data/builder'
import { addToCart } from '../lib/cart'
import {
  BUILDER_KEY,
  canOpenStep,
  emptyDraft,
  fitQuantities,
  parseDraft,
  summarize,
  type BuilderDraft,
} from '../lib/builder'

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
  const [{ draft, failed }, setState] = useState(load)
  const summary = summarize(draft)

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
    draft,
    failed,
    ...summary,
    edit,
    setStep: (step: number) => {
      if (canOpenStep(draft, step)) save({ ...draft, step })
    },
    choosePackaging: (id: string) => {
      const pkg = packagings.find((option) => option.id === id)
      if (pkg) edit({ pkgId: id, quantities: fitQuantities(draft.quantities, pkg.capacity) })
    },
    setQuantity: (id: string, qty: number) => {
      if (!boxItems.some((item) => item.id === id) || qty < 0) return
      if (summary.used - (draft.quantities[id] ?? 0) + qty > summary.capacity) return
      const quantities = { ...draft.quantities, [id]: qty }
      if (qty === 0) delete quantities[id]
      edit({ quantities })
    },
    addBox: () => {
      const { pkg, style, items, used, total } = summary
      if (!pkg || used === 0 || draft.addedLineId) return
      // Not crypto.randomUUID: it is missing on plain http, e.g. a phone on the local network.
      const id = `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
      try {
        addToCart({
          id,
          name: { ar: `صندوق مخصص - ${pkg.name.ar}`, en: `Custom box - ${pkg.name.en}` },
          price: total,
          custom: true,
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
        })
      } catch {
        setState({ draft, failed: true })
        return
      }
      save({ ...draft, addedLineId: id })
    },
    reset: () => save(emptyDraft()),
  }
}

export type BuilderState = ReturnType<typeof useBuilder>
