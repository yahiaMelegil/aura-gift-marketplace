/**
 * Maps the builder option ids (the source of truth at run time) to the design images.
 * The design package names its options with its own keys (builder-assets.json):
 *   burgundy-rigid = burgundy-box, cream-keepsake = keepsake-box, plum-petite = small-box,
 *   linen-pouch = linen-bag; dates, chocolate, oud, candle, scarf, coffee, tea, notebook, bracelet, salts
 *   = almond-dates, dark-chocolate, oud-perfume, amber-candle, silk-scarf, specialty-coffee, rose-tea,
 *   leather-notebook, pearl-bracelet, bath-salts; cream, burgundy, plum = classic-cream, burgundy-gold, deep-peach.
 */
const BASE = '/images/builder'

const packagingFiles: Record<string, string> = {
  'burgundy-rigid': 'burgundy-box',
  'cream-keepsake': 'keepsake-box',
  'plum-petite': 'small-box',
  'linen-pouch': 'linen-bag',
}
const productFiles: Record<string, string> = {
  dates: 'almond-dates',
  chocolate: 'dark-chocolate',
  oud: 'oud-perfume',
  candle: 'amber-candle',
  scarf: 'silk-scarf',
  coffee: 'specialty-coffee',
  tea: 'rose-tea',
  notebook: 'leather-notebook',
  bracelet: 'pearl-bracelet',
  salts: 'bath-salts',
}
const cardFiles: Record<string, string> = {
  cream: 'classic-cream',
  burgundy: 'burgundy-gold',
  plum: 'deep-peach',
}

export const IMAGE_SIZES = {
  packagingPreview: { width: 768, height: 512 },
  packagingThumb: { width: 360, height: 240 },
  product: { width: 480, height: 384 },
  cardPreview: { width: 640, height: 640 },
  cardPaper: { width: 320, height: 320 },
}

/** Where the card text sits inside the square preview, as a percentage of the frame. */
export const CARD_TEXT_AREA = { left: 25, right: 25, top: 20, bottom: 23 }

/** Under this width the preview is the flat paper with a wider text area (percent of the paper). */
export const FLAT_PAPER = '(max-width: 419px)'
export const PHONE_TEXT_AREA = { side: 13, top: 12 }

export const packagingImage = (id: string) => `${BASE}/packaging/${packagingFiles[id]}.webp`
export const packagingThumb = (id: string) => `${BASE}/packaging/${packagingFiles[id]}-360.webp`
export const productImage = (id: string) => `${BASE}/products/${productFiles[id]}.webp`
export const cardPreviewImage = (id: string) => `${BASE}/cards/${cardFiles[id]}-preview.webp`
export const cardPaperImage = (id: string) => `${BASE}/cards/${cardFiles[id]}-paper.webp`

export const assetIds = {
  packaging: Object.keys(packagingFiles),
  products: Object.keys(productFiles),
  cards: Object.keys(cardFiles),
}
