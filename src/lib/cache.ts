// Server only: wraps Next's data cache.
import { unstable_cache } from "next/cache";

export const TTL = {
  /** Computed summary (games only). Cheap to rebuild from the cached months. */
  summary: 60 * 60 * 12,
  /** A month that has ended. Its games no longer change. */
  finalMonth: 60 * 60 * 24 * 30,
  /** A month still in progress, or only just over. */
  liveMonth: 60 * 60 * 12,
  /** An opponent's country. */
  location: 60 * 60 * 24 * 30,
} as const;

/**
 * unstable_cache, with the cache key made from `name` and the arguments only.
 *
 * Next builds its key partly from the function's own source text. The page and the API
 * route are compiled separately, so the same function can read differently in each and
 * end up with different keys: the route then misses the page's cached data and downloads
 * everything again. Fixing the text fixes the key. Change `name` to start a fresh cache,
 * for example when the shape or rules of what is stored change.
 *
 * Results are stored as JSON, and errors are not cached.
 */
export function stableCache<A extends unknown[], R>(name: string, fn: (...args: A) => Promise<R>, revalidate: number) {
  const keyed = (...args: A) => fn(...args);
  Object.defineProperty(keyed, "toString", { value: () => `stableCache:${name}` });
  return unstable_cache(keyed, [name], { revalidate });
}