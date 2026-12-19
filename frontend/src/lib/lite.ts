/**
 * A lighter look for weak devices: no header blur, no endless decorative motion.
 * Off unless asked for (`?lite=1`, remembered; `?lite=0` turns it off). Choosing it by itself from
 * the device is written but switched off until the look is approved.
 */
const KEY = 'aura.lite'
const AUTO = false

type Device = { hardwareConcurrency?: number; deviceMemory?: number }

export const isWeakDevice = ({ hardwareConcurrency = 8, deviceMemory = 8 }: Device) =>
  hardwareConcurrency <= 4 || deviceMemory <= 4

export function applyLiteMode() {
  try {
    const asked = new URLSearchParams(window.location.search).get('lite')
    if (asked === '1' || asked === '0') localStorage.setItem(KEY, asked)
    const stored = localStorage.getItem(KEY)
    const lite = stored ? stored === '1' : AUTO && isWeakDevice(navigator as Device)
    if (lite) document.documentElement.dataset.lite = '1'
  } catch {
    // Storage is off: the normal look.
  }
}
