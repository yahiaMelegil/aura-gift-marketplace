import { Navigate, Outlet, useParams } from 'react-router'
import { LanguageSwitcher } from '../components/LanguageSwitcher'
import { isLang } from '../i18n/config'
import { I18nProvider } from '../i18n/I18nProvider'
import { readPreferredLang } from '../i18n/preference'

export function LangLayout() {
  const { lang } = useParams()

  if (!isLang(lang)) return <Navigate to={`/${readPreferredLang()}`} replace />

  return (
    <I18nProvider lang={lang}>
      {/* Temporary header: the real one is ported with the layout section. */}
      <header className="flex justify-end p-4">
        <LanguageSwitcher />
      </header>
      <main>
        <Outlet />
      </main>
    </I18nProvider>
  )
}
