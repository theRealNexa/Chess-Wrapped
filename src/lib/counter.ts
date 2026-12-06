// Server only: counts the players whose wrapped has been fetched, in a Redis set on Upstash.
// A set holds each name once, so refreshing or revisiting never raises the count.
// With no credentials, or if Upstash is unreachable, everything quietly does nothing.
import { VALID_USERNAME } from "./username";

const KEY = "boardreview:players";
const TIMEOUT_MS = 3000;

function config() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

/** Runs one Redis command over Upstash's REST API. Null on any failure. */
async function command(args: string[]): Promise<unknown> {
  const c = config();
  if (!c) return null;
  try {
    const res = await fetch(c.url, {
      method: "POST",
      headers: { Authorization: `Bearer ${c.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(args),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { result?: unknown };
    return body.result ?? null;
  } catch {
    return null;
  }
}

/** Adds a player to the set. Safe to call on every visit. */
export async function recordWrapped(username: string): Promise<void> {
  const name = username.trim().toLowerCase();
  if (!VALID_USERNAME.test(name)) return;
  await command(["SADD", KEY, name]);
}

/** How many different players have wrapped. Null if the count can't be read. */
export async function readWrappedCount(): Promise<number | null> {
  const n = await command(["SCARD", KEY]);
  return typeof n === "number" ? n : null;
}