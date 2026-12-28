import { useDocumentHead } from '../app/useDocumentHead'
import { Builder } from '../components/builder/Builder'
import { useI18n } from '../i18n/context'

export function BuildPage() {
  const { t } = useI18n()
  useDocumentHead('builder', t.build.pageTitle)

  return <Builder />
}
