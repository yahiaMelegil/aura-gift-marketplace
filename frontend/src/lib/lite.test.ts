import { afterEach, describe, expect, it } from 'vitest'
import { applyLiteMode, isWeakDevice } from './lite'

afterEach(() => {
  localStorage.clear()
  delete document.documentElement.dataset.lite
  window.history.replaceState({}, '', '/')
})

describe('lighter look', () => {
  it('counts four cores or four gigabytes as weak', () => {
    expect(isWeakDevice({ hardwareConcurrency: 4, deviceMemory: 8 })).toBe(true)
    expect(isWeakDevice({ hardwareConcurrency: 8, deviceMemory: 4 })).toBe(true)
    expect(isWeakDevice({ hardwareConcurrency: 8 })).toBe(false)
  })

  it('is off unless asked for, and the choice is remembered', () => {
    applyLiteMode()
    expect(document.documentElement.dataset.lite).toBeUndefined()

    window.history.replaceState({}, '', '/ar?lite=1')
    applyLiteMode()
    delete document.documentElement.dataset.lite
    window.history.replaceState({}, '', '/ar')
    applyLiteMode()
    expect(document.documentElement.dataset.lite).toBe('1')
  })
})
