import { DEFAULT_LANG, isLang, type Lang } from './config'

const STORAGE_KEY = 'aura.lang'

// Storage can be blocked (private mode, strict settings); the site must still work.
export function readPreferredLang(): Lang {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return isLang(stored) ? stored : DEFAULT_LANG
  } catch {
    return DEFAULT_LANG
  }
}

export function savePreferredLang(lang: Lang) {
  try {
    localStorage.setItem(STORAGE_KEY, lang)
  } catch {
    // The choice still applies through the URL.
  }
}
