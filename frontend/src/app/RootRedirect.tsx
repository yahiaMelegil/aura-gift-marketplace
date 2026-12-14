import { Navigate } from 'react-router'
import { readPreferredLang } from '../i18n/preference'

export function RootRedirect() {
  return <Navigate to={`/${readPreferredLang()}`} replace />
}
