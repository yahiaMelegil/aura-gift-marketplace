import { useQuery } from '@tanstack/react-query'
import { queryClient } from '../app/queryClient'
import { builtInContent, readContent } from '../content/siteContent'

const STORE = 'aura.site.v1'

/** The API's address. A production build without one simply shows the built-in content. */
function apiUrl(): string {
  const url = import.meta.env.VITE_API_URL as string | undefined
  if (url) return url.replace(/\/+$/, '')
  return import.meta.env.PROD ? '' : 'http://localhost:8000/api/v1'
}

function remembered(): unknown {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? 'null') ?? undefined
  } catch {
    return undefined
  }
}

/*
 * The page already shows its content, so the request waits until the first paint is over: after `load`, plus a
 * moment for the largest picture, which lazy pages draw later (measured, docs/performance.md).
 */
const SETTLE_MS = import.meta.env.MODE === 'test' ? 0 : 2000

function pageSettled(): Promise<void> {
  return new Promise((done) => {
    const wait = () => window.setTimeout(done, SETTLE_MS)
    if (document.readyState === 'complete') wait()
    else window.addEventListener('load', wait, { once: true })
  })
}

async function fetchSite(signal: AbortSignal): Promise<unknown> {
  await pageSettled()
  const response = await fetch(`${apiUrl()}/site`, {
    headers: { Accept: 'application/json' },
    credentials: 'omit',
    priority: 'low',
    signal,
  })
  if (!response.ok) throw new Error(`site ${response.status}`)
  const { data } = (await response.json()) as { data: unknown }
  try {
    localStorage.setItem(STORE, JSON.stringify(data))
  } catch {
    /* Storage is full or off: the next visit asks again. */
  }
  return data
}

export function useSiteContent() {
  const { data } = useQuery(
    {
      queryKey: ['site'],
      queryFn: ({ signal }) => fetchSite(signal),
      enabled: apiUrl() !== '',
      initialData: remembered,
      // What was remembered is shown, then checked at once.
      initialDataUpdatedAt: 0,
      staleTime: 60_000,
      retry: 1,
    },
    // Named here so a component also works outside a provider (tests).
    queryClient,
  )
  // Read on every render: it is a handful of fields, and the built-in contact details stay current.
  return data === undefined ? builtInContent() : readContent(data)
}
