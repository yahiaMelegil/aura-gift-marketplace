import { useDocumentTitle } from '../app/useDocumentTitle'
import { Builder } from '../components/builder/Builder'
import { useI18n } from '../i18n/context'

export function BuildPage() {
  const { t } = useI18n()
  useDocumentTitle(`${t.build.pageTitle} | ${t.brand}`)

  return <Builder />
}
