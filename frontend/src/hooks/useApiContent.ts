import { useQuery } from '@tanstack/react-query'
import { queryClient } from '../app/queryClient'
import { snapshotOf, type SnapshotName } from '../content/snapshot'

/* The builder's options must not land on `aura.builder.v1`: that key holds the buyer's draft. */
const storeOf = (name: string) => `aura.${name === 'builder' ? 'builder-options' : name}.v1`

/** The API's address. A production build without one simply shows the built-in content. */
function apiUrl(): string {
  const url = import.meta.env.VITE_API_URL as string | undefined
  if (url) return url.replace(/\/+$/, '')
  return import.meta.env.PROD ? '' : 'http://localhost:8000/api/v1'
}

/** When what is remembered was answered, kept beside it. */
const timeOf = (store: string) => `${store}.at`

function remembered(store: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(store) ?? 'null') ?? undefined
  } catch {
    return undefined
  }
}

/** What the page shows first: the newer of the remembered answer and the build's snapshot. */
function firstContent(name: SnapshotName): unknown {
  const kept = remembered(storeOf(name))
  const built = snapshotOf(name)
  if (!built) return kept
  let keptAt = 0
  try {
    keptAt = Number(localStorage.getItem(timeOf(storeOf(name)))) || 0
  } catch {
    /* Storage is off: there is nothing remembered either. */
  }
  return kept !== undefined && keptAt > built.takenAt ? kept : built.data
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

async function fetchContent(name: string, signal: AbortSignal): Promise<unknown> {
  await pageSettled()
  const response = await fetch(`${apiUrl()}/${name}`, {
    headers: { Accept: 'application/json' },
    credentials: 'omit',
    priority: 'low',
    signal,
  })
  if (!response.ok) throw new Error(`${name} ${response.status}`)
  const { data } = (await response.json()) as { data: unknown }
  try {
    localStorage.setItem(storeOf(name), JSON.stringify(data))
    localStorage.setItem(timeOf(storeOf(name)), String(Date.now()))
  } catch {
    /* Storage is full or off: the next visit asks again. */
  }
  return data
}

function useContent(name: SnapshotName) {
  return useQuery(
    {
      queryKey: [name],
      queryFn: ({ signal }) => fetchContent(name, signal),
      enabled: apiUrl() !== '',
      initialData: () => firstContent(name),
      // What is shown first is then checked at once.
      initialDataUpdatedAt: 0,
      staleTime: 60_000,
      retry: 1,
    },
    // Named here so a component also works outside a provider (tests).
    queryClient,
  )
}

/**
 * The `data` of a public endpoint: the build's snapshot or what was remembered at once, then the answer.
 * Undefined only when there is neither.
 * The caller reads it and falls back to the built-in content.
 */
export function useApiContent(name: SnapshotName): unknown {
  return useContent(name).data
}

/**
 * Only an answer received in this visit, never the remembered or built-in content: for what must not be
 * decided on old data, such as taking something out of the buyer's cart.
 */
export function useFreshContent(name: SnapshotName): unknown {
  const { data, dataUpdatedAt } = useContent(name)
  return dataUpdatedAt > 0 ? data : undefined
}
