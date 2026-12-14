import type { CSSProperties } from 'react'

/** Sets the --d custom property used by the CSS load-in choreography (ms). */
export const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties
