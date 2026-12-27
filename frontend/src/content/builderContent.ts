/*
 * The builder options the public site takes from the API (GET /builder). Like the rest of the content: the
 * built-in options show until an answer arrives, and stay when there is none. The API lists only what is shown.
 */
import { boxItems, cardStyles, packagings } from '../data/builder'
import type { Bi } from '../data/catalog'
import {
  CARD_TEXT_AREA,
  cardPaperImage,
  cardPreviewImage,
  packagingImage,
  packagingThumb,
  productImage,
} from '../lib/builderAssets'
import { address, both, object, text } from './read'

export type TextArea = { top: number; right: number; bottom: number; left: number }
/* A picture is '' when there is none: an option added in the admin panel before its upload. */
export type Packaging = {
  id: string
  name: Bi
  price: number
  /** In slots. */
  capacity: number
  image: string
  thumb: string
}
export type BoxItem = {
  id: string
  name: Bi
  price: number
  /** How much of the capacity one piece takes. */
  slots: number
  available: boolean
  image: string
}
export type CardStyle = {
  id: string
  name: Bi
  price: number
  bg: string
  fg: string
  textArea: TextArea
  paper: string
  preview: string
}
export type BuilderCatalog = {
  packagings: Packaging[]
  items: BoxItem[]
  cardStyles: CardStyle[]
}

/* The site's own pictures, found by the slug. */
const own = (slug: string, list: { id: string }[], picture: (id: string) => string) =>
  list.some((option) => option.id === slug) ? picture(slug) : ''

export const builtInBuilder: BuilderCatalog = {
  packagings: packagings.map(({ id, name, price, capacity }) => ({
    id,
    name,
    price,
    capacity,
    image: packagingImage(id),
    thumb: packagingThumb(id),
  })),
  items: boxItems.map(({ id, name, price }) => ({
    id,
    name,
    price,
    slots: 1,
    available: true,
    image: productImage(id),
  })),
  cardStyles: cardStyles.map(({ id, name, price, bg, fg }) => ({
    id,
    name,
    price,
    bg,
    fg,
    textArea: CARD_TEXT_AREA,
    paper: cardPaperImage(id),
    preview: cardPreviewImage(id),
  })),
}

const whole = (value: unknown, min: number, max: number) =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max

/** The fields every option has; null when one is missing. */
function option(value: unknown) {
  const row = object(value)
  const id = text(row.slug)
  const name = both(row.name)
  if (!id || !name || !whole(row.price_agorot, 0, Number.MAX_SAFE_INTEGER)) return null
  return { row, id, name, price: (row.price_agorot as number) / 100 }
}

/** The address of an uploaded picture, in the asked width when there is one. */
function upload(value: unknown, width?: number) {
  const image = object(value)
  const variants = Array.isArray(image.variants) ? image.variants.map(object) : []
  return address(variants.find((v) => v.width === width)?.url) || address(image.url)
}

function packaging(value: unknown): Packaging[] {
  const found = option(value)
  if (!found || !whole(found.row.capacity, 1, 30)) return []
  const { row, id, name, price } = found
  const image = upload(row.image)
  return [
    {
      id,
      name,
      price,
      capacity: row.capacity as number,
      image: image || own(id, packagings, packagingImage),
      thumb: upload(row.image, 360) || own(id, packagings, packagingThumb),
    },
  ]
}

function item(value: unknown): BoxItem[] {
  const found = option(value)
  if (!found || !whole(found.row.slots, 1, 30)) return []
  const { row, id, name, price } = found
  return [
    {
      id,
      name,
      price,
      slots: row.slots as number,
      available: row.is_available !== false,
      image: upload(row.image) || own(id, boxItems, productImage),
    },
  ]
}

const colour = (value: unknown) => (/^#[0-9A-Fa-f]{6}$/.test(text(value)) ? text(value) : '')

function textArea(value: unknown): TextArea {
  const { top, right, bottom, left } = object(value)
  const all = [top, right, bottom, left].every((margin) => whole(margin, 0, 90))
  const area = { top, right, bottom, left } as TextArea
  return all && area.top + area.bottom <= 90 && area.left + area.right <= 90 ? area : CARD_TEXT_AREA
}

function cardStyle(value: unknown): CardStyle[] {
  const found = option(value)
  if (!found) return []
  const { row, id, name, price } = found
  const bg = colour(row.bg_color)
  const fg = colour(row.ink_color)
  if (!bg || !fg) return []
  return [
    {
      id,
      name,
      price,
      bg,
      fg,
      textArea: textArea(row.text_area),
      paper: upload(row.paper) || own(id, cardStyles, cardPaperImage),
      preview: upload(row.preview) || own(id, cardStyles, cardPreviewImage),
    },
  ]
}

const list = <T>(value: unknown, read: (row: unknown) => T[]) =>
  Array.isArray(value) ? value.flatMap(read) : null

export function readBuilder(data: unknown): BuilderCatalog {
  const answer = object(data)
  const boxes = list(answer.packagings, packaging)
  const styles = list(answer.card_styles, cardStyle)
  return {
    // The server never hides the last packaging or card design, so an empty list is a broken answer.
    packagings: boxes?.length ? boxes : builtInBuilder.packagings,
    // No pieces at all is a real answer.
    items: list(answer.items, item) ?? builtInBuilder.items,
    cardStyles: styles?.length ? styles : builtInBuilder.cardStyles,
  }
}
