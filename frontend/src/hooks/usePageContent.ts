import { useMemo } from 'react'
import { builtInPage, readHome, readPage, type PageName } from '../content/pageContent'
import { useApiContent } from './useApiContent'
import { useSiteContent } from './useSiteContent'

export function useHomeContent() {
  const data = useApiContent('home')
  return useMemo(() => readHome(data), [data])
}

/** True once /site says the page is not shown. Before any answer every page is. */
export function usePageHidden(name: PageName) {
  const { pageTitles } = useSiteContent()
  return pageTitles !== null && !(name in pageTitles)
}

export function usePageContent(name: PageName) {
  // A hidden page is not asked for: the API answers 404.
  const hidden = usePageHidden(name)
  const data = useApiContent(`pages/${name}`, !hidden)
  return useMemo(
    () => (data === undefined ? builtInPage(name) : readPage(name, data)),
    [name, data],
  )
}
