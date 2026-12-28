import type { HeroOccasion } from '../data/heroOccasions'

export const HERO_ART = { width: 1672, height: 941 }
/**
 * The scene is at most 1100px wide, otherwise as wide as the screen. On a phone a smaller width is
 * declared on purpose, so that a dense screen takes the 720px file and not the 1672px one.
 */
export const HERO_SIZES = '(max-width: 639px) 40vw, (min-width: 1148px) 1100px, 100vw'

export interface HeroArtFiles {
  full: string
  small: string
  srcSet: string
}

/** The uploaded scene where there is one (widest size first), else the built-in one. */
export function heroImage(
  occasion: HeroOccasion,
  uploaded?: { variants: { url: string; width: number }[] } | null,
): HeroArtFiles {
  const [widest] = uploaded?.variants ?? []
  if (uploaded && widest) {
    const smallest = uploaded.variants[uploaded.variants.length - 1]
    return {
      full: widest.url,
      small: smallest.url,
      srcSet: [...uploaded.variants]
        .reverse()
        .map((size) => `${size.url} ${size.width}w`)
        .join(', '),
    }
  }
  return {
    full: `/images/hero/aura-${occasion}.webp`,
    small: `/images/hero/aura-${occasion}-720.webp`,
    srcSet: `/images/hero/aura-${occasion}-720.webp 720w, /images/hero/aura-${occasion}.webp 1672w`,
  }
}

const loading = new Map<string, Promise<void>>()

/**
 * Loads and decodes an occasion's artwork, using the same srcset and sizes as the visible image so
 * the browser picks the same file. Never rejects: a failed or slow image must not freeze the scene.
 */
export function preloadHeroImage(art: HeroArtFiles): Promise<void> {
  const known = loading.get(art.full)
  if (known) return known
  const promise = new Promise<void>((resolve) => {
    const img = new Image()
    const timer = window.setTimeout(resolve, 4000)
    const done = () => {
      window.clearTimeout(timer)
      resolve()
    }
    img.sizes = HERO_SIZES
    img.srcset = art.srcSet
    img.src = art.full
    if (typeof img.decode === 'function') img.decode().then(done, done)
    else {
      img.onload = done
      img.onerror = done
    }
  })
  loading.set(art.full, promise)
  return promise
}

/** For tests only. */
export const clearHeroImageCache = () => loading.clear()
