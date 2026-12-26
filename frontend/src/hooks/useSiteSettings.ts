import type { SiteSettings } from '../config/site'
import { useSiteContent } from './useSiteContent'

/** Contact details from the API; empty ones are hidden by whoever shows them. */
export function useSiteSettings(): SiteSettings {
  return useSiteContent().contact
}
