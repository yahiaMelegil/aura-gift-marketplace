/**
 * The occasions of the home hero. Each artwork is a transparent 1672x941 scene with an empty card;
 * the card message is real text drawn on top at the point given here (centre of the text area,
 * in percent of the artwork measured from its top left, and the card's tilt in degrees).
 * The previews are visual examples, not products: they are not tied to any product or stock.
 */
export const HERO_OCCASIONS = ['birthday', 'thank-you', 'congratulations'] as const

export type HeroOccasion = (typeof HERO_OCCASIONS)[number]

export const DEFAULT_HERO_OCCASION: HeroOccasion = 'birthday'

export const heroCard: Record<HeroOccasion, { x: number; y: number; rotate: number }> = {
  birthday: { x: 77.9, y: 33.2, rotate: 13 },
  'thank-you': { x: 77.3, y: 36.5, rotate: 12.5 },
  congratulations: { x: 78.9, y: 34.6, rotate: 12.5 },
}

export const isHeroOccasion = (value: unknown): value is HeroOccasion =>
  HERO_OCCASIONS.includes(value as HeroOccasion)

/** The cut-out icon shown inside each occasion tag (96x96, decorative). */
export const heroIcon = (occasion: HeroOccasion) => `/images/hero/aura-icon-${occasion}.webp`
