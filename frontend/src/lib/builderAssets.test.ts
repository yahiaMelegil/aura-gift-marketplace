import { describe, expect, it } from 'vitest'
import { boxItems, cardStyles, packagings } from '../data/builder'
import {
  assetIds,
  cardPaperImage,
  cardPreviewImage,
  packagingImage,
  packagingThumb,
  productImage,
} from './builderAssets'

// The files that really exist in public/images/builder, as served paths.
const files = Object.keys(import.meta.glob('../../public/images/builder/*/*.webp')).map((path) =>
  path.replace('../../public', ''),
)
const onDisk = (url: string) => files.includes(url)

describe('builder assets', () => {
  it('has a mapping for every real option id and no extra ones', () => {
    expect(assetIds.packaging.sort()).toEqual(packagings.map((option) => option.id).sort())
    expect(assetIds.products.sort()).toEqual(boxItems.map((item) => item.id).sort())
    expect(assetIds.cards.sort()).toEqual(cardStyles.map((style) => style.id).sort())
  })

  it('points every option at a file that exists', () => {
    const urls = [
      ...packagings.flatMap((option) => [packagingImage(option.id), packagingThumb(option.id)]),
      ...boxItems.map((item) => productImage(item.id)),
      ...cardStyles.flatMap((style) => [cardPreviewImage(style.id), cardPaperImage(style.id)]),
    ]
    expect(urls.filter((url) => !onDisk(url))).toEqual([])
  })

  it('keeps the design capacities', () => {
    expect(Object.fromEntries(packagings.map((option) => [option.id, option.capacity]))).toEqual({
      'burgundy-rigid': 8,
      'cream-keepsake': 6,
      'plum-petite': 4,
      'linen-pouch': 5,
    })
  })
})
