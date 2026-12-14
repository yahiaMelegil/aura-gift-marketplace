import { useLayoutEffect, type ReactNode } from 'react'
import { DIRECTIONS, type Lang } from './config'
import { I18nContext } from './context'
import { ar } from './dictionaries/ar'
import { en } from './dictionaries/en'

const dictionaries = { ar, en }

export function I18nProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  // Layout effect: the direction is applied before the browser paints.
  useLayoutEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = DIRECTIONS[lang]
  }, [lang])

  return <I18nContext value={{ lang, t: dictionaries[lang] }}>{children}</I18nContext>
}
