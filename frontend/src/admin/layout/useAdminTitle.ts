import { useEffect } from 'react'
import { t } from '../i18n'

/** "page | AURA | الإدارة" in the tab. */
export function useAdminTitle(page?: string) {
  useEffect(() => {
    document.title = page ? `${page} | ${t.titleSuffix}` : t.titleSuffix
  }, [page])
}
