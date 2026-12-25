const WINDOW_MS = 60_000
const MAX_REQUESTS = 20
const MAX_KEYS = 5_000

const hits = new Map<string, number[]>()

function prune(now: number) {
  for (const [key, stamps] of hits) {
    const recent = stamps.filter((stamp) => now - stamp < WINDOW_MS)
    if (recent.length) hits.set(key, recent)
    else hits.delete(key)
  }
}

/** Small in-memory sliding window so one client cannot hammer the AI-backed endpoint. */
export function checkRateLimit(key: string): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now()
  if (hits.size > MAX_KEYS) prune(now)

  const recent = (hits.get(key) ?? []).filter((stamp) => now - stamp < WINDOW_MS)
  if (recent.length >= MAX_REQUESTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((WINDOW_MS - (now - recent[0])) / 1000)),
    }
  }

  recent.push(now)
  hits.set(key, recent)
  return { allowed: true, retryAfterSeconds: 0 }
}
