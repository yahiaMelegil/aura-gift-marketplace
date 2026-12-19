import { afterEach, describe, expect, it, vi } from 'vitest'
import { onFrame } from './frame'

afterEach(() => vi.unstubAllGlobals())

describe('shared frame', () => {
  it('reads for everyone before anyone writes, in one frame', () => {
    const frames: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
      frames.push(callback),
    )
    vi.stubGlobal('cancelAnimationFrame', () => {})
    const log: string[] = []
    const stops = ['a', 'b'].map((name) =>
      onFrame(
        () => log.push(`read ${name}`),
        () => log.push(`write ${name}`),
      ),
    )
    log.length = 0

    window.dispatchEvent(new Event('scroll'))
    window.dispatchEvent(new Event('scroll'))
    expect(frames).toHaveLength(1)
    frames[0](0)
    expect(log).toEqual(['read a', 'read b', 'write a', 'write b'])

    stops.forEach((stop) => stop())
    window.dispatchEvent(new Event('scroll'))
    expect(frames).toHaveLength(1)
  })
})
