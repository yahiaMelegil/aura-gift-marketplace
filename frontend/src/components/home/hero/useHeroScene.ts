import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { isHeroOccasion, type HeroOccasion } from '../../../data/heroOccasions'
import { preloadHeroImage, type HeroArtFiles } from '../../../lib/heroImages'

const STORAGE_KEY = 'aura.hero.occasion'
/** Longer than the slowest picture's own timeout, so the scene never waits for ever. */
const READY_TIMEOUT_MS = 5000
/** After the curtain, long enough for the scene in front to be painted. */
const REST_DELAY_MS = 300

function readStored(fallback: HeroOccasion): HeroOccasion {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY)
    return isHeroOccasion(stored) ? stored : fallback
  } catch {
    return fallback
  }
}

/** Milliseconds of the curtain that are still left, so the entrance starts right after it. */
function curtainWait() {
  const value = getComputedStyle(document.documentElement).getPropertyValue('--intro').trim()
  const seconds = value.endsWith('ms') ? parseFloat(value) / 1000 : parseFloat(value)
  return Number.isFinite(seconds) ? Math.max(0, seconds * 1000 - performance.now()) : 0
}

/**
 * The chosen occasion for the hero carousel.
 * - The hero shows once the scene in front is decoded; the other two load behind it.
 * - The choice is highlighted at once; `stage` (what the carousel moves to) follows when that
 *   picture is decoded, and the newest choice always wins.
 */
export function useHeroScene(
  /** The first scene of the admin panel's order is the default. */
  initial: HeroOccasion,
  artOf: (occasion: HeroOccasion) => HeroArtFiles,
) {
  const [selected, setSelected] = useState(() => readStored(initial))
  const art = useRef(artOf)
  useLayoutEffect(() => {
    art.current = artOf
  })
  const [stage, setStage] = useState<HeroOccasion>(selected)
  const [ready, setReady] = useState(false)
  const [wait, setWait] = useState(0)
  /** Set once the hero has been painted: the other two pictures may be fetched. */
  const [rest, setRest] = useState(false)
  const newest = useRef(0)
  const first = useRef(selected)

  const markReady = useCallback(() => {
    setReady((was) => {
      if (!was) setWait(curtainWait())
      return true
    })
  }, [])

  useEffect(() => {
    let current = true
    // The scene in front is all the first paint needs; the others follow (see HeroScene).
    void preloadHeroImage(art.current(first.current)).then(() => current && markReady())
    const timer = window.setTimeout(markReady, READY_TIMEOUT_MS)
    return () => {
      current = false
      window.clearTimeout(timer)
    }
  }, [markReady])

  useEffect(() => {
    if (!ready) return
    const timer = window.setTimeout(() => setRest(true), wait + REST_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [ready, wait])

  const select = useCallback((occasion: HeroOccasion) => {
    setSelected(occasion)
    try {
      sessionStorage.setItem(STORAGE_KEY, occasion)
    } catch {
      // The choice just is not remembered.
    }
    const turn = ++newest.current
    void preloadHeroImage(art.current(occasion)).then(() => {
      if (turn === newest.current) setStage(occasion)
    })
  }, [])

  const prefetch = useCallback(
    (occasion: HeroOccasion) => void preloadHeroImage(art.current(occasion)),
    [],
  )

  return { selected, stage, ready, rest, wait, select, prefetch }
}

export type HeroScene = ReturnType<typeof useHeroScene>
