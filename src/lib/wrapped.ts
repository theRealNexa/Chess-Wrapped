import { unstable_cache } from "next/cache";
import { getPeriodGames, getStats, REVALIDATE_SECONDS } from "./chesscom";
import { summarize } from "./stats";

/**
 * Caches the computed summary, which stays small however many games were played.
 * Raw monthly archives can exceed Next's 2MB cache limit. Errors are not cached.
 * Returns null if the user does not exist.
 */
export const getYearSummary = unstable_cache(
  async (username: string, timeZone: string) => {
    const stats = await getStats(username);
    if (!stats) return null;
    const games = await getPeriodGames(username);
    return summarize(username, games, stats, timeZone);
  },
  ["year-summary-v5"], // bumped: the summary gained new fields (first game, loss streak, endings...)
  { revalidate: REVALIDATE_SECONDS }
);