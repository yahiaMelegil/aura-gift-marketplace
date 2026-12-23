export function vercelConfig(apiUrl?: string): {
  ignoreCommand: string
  rewrites: { source: string; destination: string }[]
  headers: { source: string; headers: { key: string; value: string }[] }[]
}
