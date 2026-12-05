import { unstable_cache } from "next/cache";
import { getPeriodGames, getStats, REVALIDATE_SECONDS, type PlayerStats } from "./chesscom";
import { summarize, withRatings } from "./stats";

/**
 * Caches the computed summary without ratings. It stays small however many games were
 * played; raw monthly archives can exceed Next's 2MB cache limit. Errors are not cached.
 */
const loadGameSummary = async (username: string, timeZone: string) =>
  summarize(username, await getPeriodGames(username), {}, timeZone);
// Next puts the function's compiled source in the cache key, and that differs between the
// page and API route bundles. A fixed text lets them share one entry.
loadGameSummary.toString = () => "loadGameSummary";

const getGameSummary = unstable_cache(
  loadGameSummary,
  ["year-summary-v7"], // bumped: ratings are no longer part of the cached summary
  { revalidate: REVALIDATE_SECONDS }
);

/**
 * The cached games plus today's ratings: one request for a returning player.
 * Returns null if the user does not exist.
 */
export async function getYearSummary(username: string, timeZone: string) {
  let stats: PlayerStats | null;
  try {
    stats = await getStats(username);
  } catch {
    stats = {}; // show the year without ratings rather than fail a cached player
  }
  if (!stats) return null;
  return withRatings(await getGameSummary(username, timeZone), stats);
}
