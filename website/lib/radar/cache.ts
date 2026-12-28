/**
 * L1 Cache using Cloudflare Workers Cache API (`caches.default`) when available,
 * with a bounded in-isolate Map fallback for local Node/dev environments.
 */

interface MemoryEntry<T> {
  value: T;
  expiresAt: number;
  staleUntil: number;
}

const memoryFallback = new Map<string, MemoryEntry<unknown>>();
const MAX_MEMORY_ENTRIES = 200;

function getEdgeCache(): Cache | null {
  try {
    const g = globalThis as unknown as { caches?: { default?: Cache } };
    return g.caches?.default ?? null;
  } catch {
    return null;
  }
}

function buildCacheRequest(key: string): Request {
  const encoded = encodeURIComponent(key);
  return new Request(`https://cache.falqo-radar.internal/${encoded}`, { method: "GET" });
}

export interface CacheLookupResult<T> {
  value: T;
  stale: boolean;
}

export async function cacheGet<T>(key: string): Promise<CacheLookupResult<T> | null> {
  const edge = getEdgeCache();
  if (edge) {
    try {
      const res = await edge.match(buildCacheRequest(key));
      if (res) {
        const stored = (await res.json()) as {
          value: T;
          expiresAt: number;
          staleUntil: number;
        };
        const now = Date.now();
        if (now < stored.expiresAt) return { value: stored.value, stale: false };
        if (now < stored.staleUntil) return { value: stored.value, stale: true };
      }
    } catch {
      // Fall back to memory map safely
    }
  }

  const entry = memoryFallback.get(key) as MemoryEntry<T> | undefined;
  if (!entry) return null;
  const now = Date.now();
  if (now < entry.expiresAt) return { value: entry.value, stale: false };
  if (now < entry.staleUntil) return { value: entry.value, stale: true };
  memoryFallback.delete(key);
  return null;
}

export async function cacheSet<T>(
  key: string,
  value: T,
  ttlSeconds: number,
  staleWhileRevalidateSeconds = 300
): Promise<void> {
  const now = Date.now();
  const payload = {
    value,
    expiresAt: now + ttlSeconds * 1000,
    staleUntil: now + (ttlSeconds + staleWhileRevalidateSeconds) * 1000,
  };

  const edge = getEdgeCache();
  if (edge) {
    try {
      const response = new Response(JSON.stringify(payload), {
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": `public, max-age=${ttlSeconds + staleWhileRevalidateSeconds}`,
        },
      });
      await edge.put(buildCacheRequest(key), response);
    } catch {
      // Ignore edge cache put errors
    }
  }

  memoryFallback.set(key, payload);
  if (memoryFallback.size > MAX_MEMORY_ENTRIES) {
    const firstKey = memoryFallback.keys().next().value;
    if (firstKey) memoryFallback.delete(firstKey);
  }
}
