import { siteSettings, type SiteSettings } from '../config/site'

/** Will read GET /api/v1/settings once the backend exists. */
export function useSiteSettings(): SiteSettings {
  return siteSettings
}
