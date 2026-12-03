export const MODES = ["bullet", "blitz", "rapid", "daily"] as const;
export type Mode = (typeof MODES)[number];

// Reporting period: Jan 1 - Nov 30, 2026 (end is exclusive: Dec 1 00:00 UTC).
export const PERIOD = {
  label: "January — November 2026",
  year: 2026,
  months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  start: Date.UTC(2026, 0, 1) / 1000,
  end: Date.UTC(2026, 11, 1) / 1000,
};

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

// Chess.com refreshes endpoints at most every 12h, so cache for that long.
async function getJson<T>(path: string): Promise<T | null> {
  const res = await fetch(`${BASE}/${path}`, {
    headers: HEADERS,
    next: { revalidate: 60 * 60 * 12 },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new ChessComError(res.status, `Chess.com API error ${res.status}`);
  return (await res.json()) as T;
}

/** Returns null if the user does not exist. */
export function getStats(username: string) {
  return getJson<PlayerStats>(`${username}/stats`);
}

/** Monthly archives, fetched serially (Chess.com asks clients not to parallelize). */
export async function getPeriodGames(username: string): Promise<ChessComGame[]> {
  const all: ChessComGame[] = [];
  for (const m of PERIOD.months) {
    const mm = String(m).padStart(2, "0");
    const data = await getJson<{ games: ChessComGame[] }>(
      `${username}/games/${PERIOD.year}/${mm}`
    );
    if (data?.games) all.push(...data.games);
  }
  return all;
}