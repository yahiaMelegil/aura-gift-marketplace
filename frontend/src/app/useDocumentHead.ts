import { useEffect } from 'react'
import type { PageName } from '../content/pageContent'
import { usePageContent } from '../hooks/usePageContent'
import { useSiteContent } from '../hooks/useSiteContent'
import { useI18n } from '../i18n/context'
import { useDocumentTitle } from './useDocumentTitle'

/** The tab's title and the page's description, from the admin panel; `builtIn` until it answers. */
export function useDocumentHead(name: PageName, builtIn: string, { brand = true } = {}) {
  const { lang, t } = useI18n()
  const title = useSiteContent().pageTitles?.[name]?.[lang] ?? builtIn
  const description = usePageContent(name).description?.[lang]
  useDocumentTitle(brand ? `${title} | ${t.brand}` : title)

  // index.html carries no description of its own: it is added for the page and taken away with it.
  useEffect(() => {
    if (!description) return
    const meta = document.createElement('meta')
    meta.name = 'description'
    meta.content = description
    document.head.append(meta)
    return () => meta.remove()
  }, [description])
}
