/*
 * The boxes and occasions the public site takes from the API (GET /products and /occasions). Like the rest of
 * the content: the built-in catalog shows until an answer arrives, and stays when there is none.
 */
import { occasions, products, type Occasion, type Product } from '../data/catalog'
import { address, both, object, text } from './read'

/** The built-in picture of a box the site knows. */
const builtInImage = (slug: string) => products.find((box) => box.id === slug)?.image ?? ''

/** The first uploaded picture in the sizes the site uses. */
function photos(value: unknown): Product['photos'] {
  const first = object(Array.isArray(value) ? value[0] : undefined)
  const variants = Array.isArray(first.variants) ? first.variants.map(object) : []
  const sized = (width: number) => address(variants.find((v) => v.width === width)?.url)
  const photo = address(first.url)
  if (!photo) return undefined
  return { photo, compact: sized(480) || photo, thumb: sized(116) || photo }
}

function product(value: unknown): Product[] {
  const row = object(value)
  const id = text(row.slug)
  const name = both(row.name)
  const description = both(row.description)
  const agorot = row.price_agorot
  if (!id || !name || !description || !Number.isInteger(agorot) || (agorot as number) < 0) return []

  return [
    {
      id,
      name,
      description,
      price: (agorot as number) / 100,
      image: builtInImage(id),
      photos: photos(row.images),
      occasions: Array.isArray(row.occasions) ? row.occasions.map(text).filter(Boolean) : [],
      featured: Number.isInteger(row.featured_position) ? (row.featured_position as number) : null,
      available: row.is_available !== false,
      tag: both(row.badge) ?? undefined,
      brand: both(row.brand) ?? undefined,
    },
  ]
}

function occasion(value: unknown): Occasion[] {
  const row = object(value)
  const slug = text(row.slug)
  const name = both(row.name)
  return slug && name ? [{ slug, name, showOnHome: row.show_on_home === true }] : []
}

/** An empty list is a real answer; anything that is not a list is not. */
export const readProducts = (data: unknown): Product[] =>
  Array.isArray(data) ? data.flatMap(product) : products
export const readOccasions = (data: unknown): Occasion[] =>
  Array.isArray(data) ? data.flatMap(occasion) : occasions
