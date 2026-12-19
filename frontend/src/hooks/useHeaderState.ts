import { useEffect, useState } from 'react'

/** Whether the page has left the top: the header turns from transparent to ivory with an edge. */
export function useHeaderState() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return { scrolled }
}
