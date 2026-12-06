// Server only: a player's games for the period, read month by month through the cache.
import { archiveMonths, getMonthGames, type ChessComGame, type Side } from "./chesscom";
import { stableCache, TTL } from "./cache";

/** Next will not store an item over 2MB, so stay well clear of it. */
export const MAX_MONTH_BYTES = 1_800_000;
const DAY_MS = 24 * 60 * 60 * 1000;

// The only PGN tags the numbers use: game times (playtime) and the opening.
const KEPT_TAG = /^\[(UTCDate|UTCTime|EndDate|EndTime|ECOUrl|ECO) "/;

/** The header lines the stats read. The move list is most of a PGN and nothing uses it. */
export function slimPgn(pgn: string | undefined): string | undefined {
  if (pgn === undefined) return undefined;
  return pgn
    .split(/\r?\n/)
    .filter((line) => KEPT_TAG.test(line))
    .join("\n");
}

const slimSide = (s: Side): Side => ({ username: s.username, result: s.result, rating: s.rating });

/** Keeps only what summarize() reads, so a month stays small enough to cache. */
export function slimGame(g: ChessComGame): ChessComGame {
  return {
    url: g.url,
    end_time: g.end_time,
    rules: g.rules,
    time_class: g.time_class,
    time_control: g.time_control,
    white: slimSide(g.white),
    black: slimSide(g.black),
    pgn: slimPgn(g.pgn),
    eco: g.eco,
  };
}

/** A month ("2026/03") is final a day after it ends. Until then, games can still arrive. */
export function isFinalMonth(month: string, now = Date.now()): boolean {
  const [year, m] = month.split("/").map(Number);
  return now >= Date.UTC(year, m, 1) + DAY_MS; // m is 1-based, so this is the 1st of the next month
}

type Month = { games: ChessComGame[] } | { oversized: true };

async function fetchMonth(username: string, month: string): Promise<Month> {
  const games = (await getMonthGames(username, month)).map(slimGame);
  return JSON.stringify(games).length > MAX_MONTH_BYTES ? { oversized: true } : { games };
}

// Two caches, because a cache's lifetime is fixed when it is made.
const finalMonth = stableCache("games-month-final-v1", fetchMonth, TTL.finalMonth);
const liveMonth = stableCache("games-month-live-v1", fetchMonth, TTL.liveMonth);

/**
 * The player's games from every archive that can hold period games for their time zone.
 * Months are cached by player alone, so a different time zone reuses them.
 * Requests go one at a time, as Chess.com asks. A month too big to cache is read each time.
 */
export async function getPeriodGames(username: string, timeZone = "UTC", now = Date.now()): Promise<ChessComGame[]> {
  const name = username.toLowerCase();
  const all: ChessComGame[] = [];
  for (const month of archiveMonths(timeZone)) {
    const cached = await (isFinalMonth(month, now) ? finalMonth : liveMonth)(name, month);
    const games = "games" in cached ? cached.games : (await getMonthGames(name, month)).map(slimGame);
    all.push(...games);
  }
  return all;
}