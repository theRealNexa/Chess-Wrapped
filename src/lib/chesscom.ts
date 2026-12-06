export const MODES = ["bullet", "blitz", "rapid", "daily"] as const;
export type Mode = (typeof MODES)[number];

// Reporting period: Jan 1 - Nov 30, 2026 (end is exclusive: Dec 1 00:00 UTC).
export const PERIOD = {
  label: "January — November 2026",
  start: Date.UTC(2026, 0, 1) / 1000,
  end: Date.UTC(2026, 11, 1) / 1000,
};

// Chess.com files games by UTC month, but the period is read on the player's own calendar.
// So a game can sit in the archive of a month either side of the period:
//   - ahead of UTC (Lagos, Europe, Asia): the first hours of Jan 1 are still Dec 31 in UTC
//   - behind UTC (the Americas): the evening of Nov 30 is already Dec 1 in UTC
// The other side never matters, so each player fetches at most one extra month.
// summarize() trims to the exact dates.
const PERIOD_MONTHS = Array.from({ length: 11 }, (_, i) => `2026/${String(i + 1).padStart(2, "0")}`);

/** Minutes the zone is ahead of UTC (negative when behind) at the given moment. */
export function utcOffsetMinutes(timeZone: string, epochMs: number): number {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(epochMs));
  const p: Record<string, number> = {};
  for (const part of parts) if (part.type !== "literal") p[part.type] = Number(part.value);
  const asIfUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second);
  return Math.round((asIfUtc - Math.floor(epochMs / 1000) * 1000) / 60_000);
}

/** The monthly archives that can hold games for the period, for a player in this zone. */
export function archiveMonths(timeZone = "UTC"): string[] {
  const aheadAtStart = utcOffsetMinutes(timeZone, PERIOD.start * 1000 - 1) > 0;
  const behindAtEnd = utcOffsetMinutes(timeZone, PERIOD.end * 1000) < 0;
  return [...(aheadAtStart ? ["2025/12"] : []), ...PERIOD_MONTHS, ...(behindAtEnd ? ["2026/12"] : [])];
}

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
  pgn?: string; // only its header lines are read: times and opening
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
  "User-Agent": "ChessReviewed/0.1 (github.com/theRealNexa/Chess-Wrapped)",
};

// Waits before the 2nd and 3rd attempts.
const RETRY_DELAYS_MS = [1000, 3000];
const REQUEST_TIMEOUT_MS = 15_000;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Rate limits, server errors and network failures are worth retrying. */
const isTemporary = (e: unknown) =>
  !(e instanceof ChessComError) || e.status === 429 || e.status >= 500;

// Responses are not cached here; see games.ts, wrapped.ts and countries.ts.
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

/** One monthly archive. Empty when the player has none for that month. */
export async function getMonthGames(username: string, month: string): Promise<ChessComGame[]> {
  const data = await getJson<{ games?: ChessComGame[] }>(`${username}/games/${month}`);
  return data?.games ?? [];
}