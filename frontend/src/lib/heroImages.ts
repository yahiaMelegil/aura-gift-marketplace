import type { HeroOccasion } from '../data/heroOccasions'

export const HERO_ART = { width: 1672, height: 941 }
/**
 * The scene is at most 1100px wide, otherwise as wide as the screen. On a phone a smaller width is
 * declared on purpose, so that a dense screen takes the 720px file and not the 1672px one.
 */
export const HERO_SIZES = '(max-width: 639px) 40vw, (min-width: 1148px) 1100px, 100vw'

export const heroImage = (occasion: HeroOccasion) => ({
  full: `/images/hero/aura-${occasion}.webp`,
  small: `/images/hero/aura-${occasion}-720.webp`,
  srcSet: `/images/hero/aura-${occasion}-720.webp 720w, /images/hero/aura-${occasion}.webp 1672w`,
})

const loading = new Map<HeroOccasion, Promise<void>>()

/**
 * Loads and decodes an occasion's artwork, using the same srcset and sizes as the visible image so
 * the browser picks the same file. Never rejects: a failed or slow image must not freeze the scene.
 */
export function preloadHeroImage(occasion: HeroOccasion): Promise<void> {
  const known = loading.get(occasion)
  if (known) return known
  const promise = new Promise<void>((resolve) => {
    const img = new Image()
    const timer = window.setTimeout(resolve, 4000)
    const done = () => {
      window.clearTimeout(timer)
      resolve()
    }
    img.sizes = HERO_SIZES
    img.srcset = heroImage(occasion).srcSet
    img.src = heroImage(occasion).full
    if (typeof img.decode === 'function') img.decode().then(done, done)
    else {
      img.onload = done
      img.onerror = done
    }
  })
  loading.set(occasion, promise)
  return promise
}

/** For tests only. */
export const clearHeroImageCache = () => loading.clear()
