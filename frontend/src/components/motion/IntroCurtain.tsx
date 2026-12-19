import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { LogoMark } from '../brand/Logo'

/**
 * First-load curtain: a burgundy lid that parts along a gold seam. The animation is pure CSS,
 * never traps focus (pointer-events: none) and is hidden for reduced-motion users.
 * It plays only on a fresh page load, not on in-app navigation.
 */
export function IntroCurtain() {
  const { pathname } = useLocation()
  const firstPath = useRef(pathname)

  // After the first client-side navigation, load-in animations stop waiting for the curtain.
  useEffect(() => {
    if (pathname !== firstPath.current) document.documentElement.dataset.nav = '1'
  }, [pathname])

  return (
    <div className="curtain" aria-hidden="true">
      <div className="curtain-half curtain-top" />
      <div className="curtain-half curtain-bottom" />
      <div className="curtain-mark">
        <LogoMark light className="h-24 w-auto" />
        <span className="curtain-rule" />
      </div>
    </div>
  )
}
