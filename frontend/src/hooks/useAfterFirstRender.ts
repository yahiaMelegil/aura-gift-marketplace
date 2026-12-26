import { useDeferredValue } from 'react'

/**
 * False for the first render, then true in a render of its own. For content that would otherwise be drawn in
 * the same task as the page's largest picture and hold it back (measured, docs/performance.md).
 */
export const useAfterFirstRender = () => useDeferredValue(true, false)
