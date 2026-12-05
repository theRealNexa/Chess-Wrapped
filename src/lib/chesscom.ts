export const MODES = ["bullet", "blitz", "rapid", "daily"] as const;
export type Mode = (typeof MODES)[number];

// Reporting period: Jan 1 - Nov 30, 2026 (end is exclusive: Dec 1 00:00 UTC).
export const PERIOD = {
  label: "January — November 2026",
  start: Date.UTC(2026, 0, 1) / 1000,
  end: Date.UTC(2026, 11, 1) / 1000,
};

// Archives to fetch: the period plus one month on each side, because a game near a
// boundary can sit in a neighbouring month's archive on the player's own calendar.
// summarize() trims to the exact dates.
const ARCHIVES = [
  "2025/12",
  ...Array.from({ length: 12 }, (_, i) => `2026/${String(i + 1).padStart(2, "0")}`),
];

// The reporting period has ended, so its games and opponents' countries hardly change.
// Current ratings do change, and are not cached.
export const REVALIDATE_SECONDS = 60 * 60 * 24 * 30;

export interface Side {
  username: string;
  result: string;
  rating: number;
}

export interface ChessComGame {
  url: string;
  end_time: number;
  rules: string;
  time_class: string;
  time_control?: string; // e.g. "600", "180+2", "1/259200" (daily)
  white: Side;
  black: Side;
  pgn?: string; // opening is read from its headers
  eco?: string; // opening URL
}

export interface ModeStats {
  last?: { rating: number };
  best?: { rating: number; date?: number };
  record?: { win: number; loss: number; draw: number };
}

export type PlayerStats = Partial<Record<`chess_${Mode}`, ModeStats>>;

export class ChessComError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const BASE = "https://api.chess.com/pub/player";
const HEADERS = {
  "User-Agent": "Chess-Wrapped/0.1 (github.com/theRealNexa/Chess-Wrapped)",
};

// Waits before the 2nd and 3rd attempts.
const RETRY_DELAYS_MS = [1000, 3000];
const REQUEST_TIMEOUT_MS = 15_000;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Rate limits, server errors and network failures are worth retrying. */
const isTemporary = (e: unknown) =>
  !(e instanceof ChessComError) || e.status === 429 || e.status >= 500;

// Responses are not cached here; see wrapped.ts.
async function getOnce<T>(path: string): Promise<T | null> {
  const res = await fetch(`${BASE}/${path}`, {
    headers: HEADERS,
    cache: "no-store",
    // The signal also stops React reusing a failed response when we retry.
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new ChessComError(res.status, `Chess.com API error ${res.status}`);
  return (await res.json()) as T;
}

/** Retries one request, so a single bad month doesn't throw away the others. */
async function getJson<T>(path: string): Promise<T | null> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await getOnce<T>(path);
    } catch (e) {
      if (attempt >= RETRY_DELAYS_MS.length || !isTemporary(e)) throw e;
      await sleep(RETRY_DELAYS_MS[attempt]);
    }
  }
}

/** Returns null if the user does not exist. */
export function getStats(username: string) {
  return getJson<PlayerStats>(`${username}/stats`);
}

/** Public profile; `country` is a URL ending in the country code. */
export function getProfile(username: string) {
  return getJson<{ country?: string }>(username);
}

/** Monthly archives, fetched serially (Chess.com asks clients not to parallelize). */
export async function getPeriodGames(username: string): Promise<ChessComGame[]> {
  const all: ChessComGame[] = [];
  for (const month of ARCHIVES) {
    const data = await getJson<{ games: ChessComGame[] }>(`${username}/games/${month}`);
    if (data?.games) all.push(...data.games);
  }
  return all;
}