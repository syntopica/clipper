const TRACKING_PREFIXES = ['utm_']
const TRACKING_KEYS = ['fbclid', 'gclid', 'mc_cid', 'mc_eid', 'ref_src']

export function normalizeUrl(url: string): string {
  const parsed = new URL(url)
  parsed.hash = ''
  parsed.username = ''
  parsed.password = ''
  // Copied first: deleting while iterating the live keys skips entries.
  for (const key of Array.from(parsed.searchParams.keys())) {
    const isTracking =
      TRACKING_PREFIXES.some((prefix) => key.startsWith(prefix)) ||
      TRACKING_KEYS.includes(key)
    if (isTracking) parsed.searchParams.delete(key)
  }
  return parsed.toString().replace(/\?$/, '')
}
