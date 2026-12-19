import { useEffect, useState } from 'react'
import { onFrame } from '../lib/frame'

/** Whether the page has left the top: the header turns from transparent to ivory with an edge. */
export function useHeaderState() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(
    () =>
      onFrame(
        () => window.scrollY > 8,
        (value) => setScrolled(value),
      ),
    [],
  )

  return { scrolled }
}
