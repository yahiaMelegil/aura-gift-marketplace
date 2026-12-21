/*
 * The token lives in sessionStorage: it ends with the tab and is never shared between tabs.
 * It is never put in a URL or a log. Only the token and its end are stored: no user data, no orders.
 */
const KEY = 'aura.admin.session'

interface Stored {
  token: string
  expiresAt: string
}

function read(): Stored | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Stored) : null
  } catch {
    return null
  }
}

export function saveSession(token: string, expiresAt: string) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ token, expiresAt } satisfies Stored))
  } catch {
    /* Storage is blocked: the session lasts until the page is reloaded. */
  }
}

export function clearSession() {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    /* Nothing to clear. */
  }
}

/** The token, or null when there is none or its end has passed. */
export function readToken(): string | null {
  const stored = read()
  if (!stored?.token) return null
  if (stored.expiresAt && Date.parse(stored.expiresAt) <= Date.now()) {
    clearSession()
    return null
  }
  return stored.token
}
