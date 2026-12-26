/**
 * Pictures of the gift boxes in the catalog redesign. The keys are the real product ids of
 * `data/catalog.ts`; the values are the file names in `public/images/catalog/products`.
 */
const files: Record<string, string> = {
  'oud-evening': 'oud-evening',
  'silk-and-cacao': 'silk-cacao',
  'morning-ritual': 'morning-ritual',
  'pearl-letter': 'pearl-letter',
  'quiet-hours': 'quiet-hours',
  'the-atelier': 'atelier-box',
}

const base = '/images/catalog/products'

export const CATALOG_IMAGE = {
  photo: { width: 720, height: 720 },
  compact: { width: 480, height: 360 },
}

export const catalogImageIds = Object.keys(files)

/** 720x720 photo and 480x360 compact copy, or `undefined` for a product without a design picture. */
export function catalogPictures(id: string) {
  const file = files[id]
  if (!file) return undefined
  return { photo: `${base}/${file}.webp`, compact: `${base}/${file}-compact.webp` }
}

export const CATALOG_HERO = {
  desktop: '/images/catalog/hero/gift-boxes-hero.webp',
  mobile: '/images/catalog/hero/gift-boxes-hero-mobile.webp',
  desktopSize: { width: 1440, height: 720 },
  mobileSize: { width: 760, height: 398 },
}

export const PRICE_TAG = '/images/catalog/ui/price-tag.webp'

/** The pictures of a box: the uploaded ones, else the site's own, else none. */
export const boxPictures = (box: { id: string; photos?: { photo: string; compact: string } }) =>
  box.photos ?? catalogPictures(box.id)
