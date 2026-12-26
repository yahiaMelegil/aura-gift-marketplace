import { builtInContent, readContent } from '../content/siteContent'
import { useApiContent } from './useApiContent'

export function useSiteContent() {
  const data = useApiContent('site')
  // Read on every render: it is a handful of fields, and the built-in contact details stay current.
  return data === undefined ? builtInContent() : readContent(data)
}
