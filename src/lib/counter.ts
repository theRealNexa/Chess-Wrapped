// Server only: remembers the players whose recap has been fetched, in Upstash Redis.
//   - a set holds each name once, so refreshing or revisiting never raises the count
//   - a short list holds the ten most recent players, newest first
// With no credentials, or if Upstash is unreachable, everything quietly does nothing.
import { VALID_USERNAME } from "./username";

const PLAYERS_KEY = "boardreview:players";
const RECENT_KEY = "boardreview:recent";
export const RECENT_MAX = 10;
const TIMEOUT_MS = 3000;

function config() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

/** One request to Upstash's REST API. Null on any failure. */
async function request(path: string, body: unknown): Promise<unknown> {
  const c = config();
  if (!c) return null;
  try {
    const res = await fetch(`${c.url}${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${c.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

/** Runs one Redis command and returns its result. */
async function command(args: string[]): Promise<unknown> {
  const body = (await request("", args)) as { result?: unknown } | null;
  return body?.result ?? null;
}

/**
 * Adds a player to the set and moves them to the front of the recent list, without a repeat.
 * Safe to call on every visit.
 */
export async function recordWrapped(username: string): Promise<void> {
  const name = username.trim().toLowerCase();
  if (!VALID_USERNAME.test(name)) return;
  await request("/pipeline", [
    ["SADD", PLAYERS_KEY, name],
    ["LREM", RECENT_KEY, "0", name],
    ["LPUSH", RECENT_KEY, name],
    ["LTRIM", RECENT_KEY, "0", String(RECENT_MAX - 1)],
  ]);
}

/** How many different players have reviewed their year. Null if the count can't be read. */
export async function readWrappedCount(): Promise<number | null> {
  const n = await command(["SCARD", PLAYERS_KEY]);
  return typeof n === "number" ? n : null;
}

/** The last players to review, newest first. Empty if they can't be read. */
export async function readRecentPlayers(): Promise<string[]> {
  const list = await command(["LRANGE", RECENT_KEY, "0", String(RECENT_MAX - 1)]);
  if (!Array.isArray(list)) return [];
  return list.filter((n): n is string => typeof n === "string" && VALID_USERNAME.test(n));
}