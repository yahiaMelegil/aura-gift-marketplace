import type { CSSProperties } from 'react'

/** `#rrggbb` as the "h s% l%" the stylesheet's tint takes. */
function hsl(hex: string) {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const light = (max + min) / 2
  const spread = max - min
  const saturation = spread ? spread / (1 - Math.abs(2 * light - 1)) : 0
  const hue = !spread
    ? 0
    : max === r
      ? ((g - b) / spread + 6) % 6
      : max === g
        ? (b - r) / spread + 2
        : (r - g) / spread + 4
  return `${(hue * 60).toFixed(1)} ${(saturation * 100).toFixed(1)}% ${(light * 100).toFixed(1)}%`
}

/** The inline colour of a scene's tint; nothing keeps the stylesheet's own. */
export const tintStyle = (tint: string | null) =>
  tint ? ({ '--tint': hsl(tint) } as CSSProperties) : undefined
