// Stand-in for next/cache in tests: a real in-memory cache, so tests can see what is reused.
// Use it with: vi.mock("next/cache", () => import("./__fixtures__/next-cache"))
type Fn = (...args: never[]) => Promise<unknown>;

// Kept on globalThis so every copy of this module sees the same list, even after vi.resetModules().
type Registered = { cb: Fn; keyParts: string[]; revalidate: number };
const holder = globalThis as unknown as { __nextCacheRegistered?: Registered[] };
export const registered: Registered[] = (holder.__nextCacheRegistered ??= []);

export function unstable_cache<T extends Fn>(cb: T, keyParts: string[] = [], options: { revalidate?: number } = {}): T {
  registered.push({ cb, keyParts, revalidate: options.revalidate ?? 0 });
  const store = new Map<string, unknown>();
  return (async (...args: unknown[]) => {
    const key = JSON.stringify(args);
    if (!store.has(key)) store.set(key, JSON.parse(JSON.stringify(await (cb as unknown as (...a: unknown[]) => Promise<unknown>)(...args)) ?? "null"));
    return store.get(key);
  }) as unknown as T;
}