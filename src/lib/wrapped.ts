import { getStats } from "./chesscom";
import { stableCache, TTL } from "./cache";
import { getPeriodGames } from "./games";
import { withRatings } from "./ratings";
import { summarize, type YearSummary } from "./stats";

/**
 * The summary from the player's games, with no ratings in it. It stays small however many
 * games were played, and it is cheap to rebuild because the months are cached separately.
 * Keyed by lower-case name and time zone. Errors are not cached.
 */
const getGamesSummary = stableCache(
  "year-summary-v7", // bumped: ratings moved out of the cached summary
  async (username: string, timeZone: string) => summarize(username, await getPeriodGames(username, timeZone), {}, timeZone),
  TTL.summary
);

/**
 * Current ratings are read fresh each time, which also tells us whether the player exists.
 * Returns null if they do not.
 */
export async function getYearSummary(username: string, timeZone: string): Promise<YearSummary | null> {
  const stats = await getStats(username);
  if (!stats) return null;
  const summary = await getGamesSummary(username.toLowerCase(), timeZone);
  return { ...withRatings(summary, stats), username };
}

/** The opponents to look up locations for. Null if the player does not exist. */
export async function getOpponentSample(username: string, timeZone: string): Promise<string[] | null> {
  if (!(await getStats(username))) return null;
  return (await getGamesSummary(username.toLowerCase(), timeZone)).insights.opponentSample;
}