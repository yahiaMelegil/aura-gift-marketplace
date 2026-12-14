import { createContext, useContext } from 'react'
import type { Lang } from './config'
import type { Dictionary } from './dictionaries/ar'

export const I18nContext = createContext<{ lang: Lang; t: Dictionary } | null>(null)

export function useI18n() {
  const value = useContext(I18nContext)
  if (!value) throw new Error('useI18n must be used inside I18nProvider')
  return value
}
