import type { PlayerStats } from "./chesscom";
import type { YearSummary } from "./stats";

/**
 * Puts today's ratings on a summary. They come from the player's current stats, not their
 * games, so they are added after the cached summary rather than stored in it.
 */
export function withRatings(summary: YearSummary, stats: PlayerStats): YearSummary {
  return {
    ...summary,
    modes: summary.modes.map((m) => ({
      ...m,
      currentRating: stats[`chess_${m.mode}`]?.last?.rating ?? null,
      bestRating: stats[`chess_${m.mode}`]?.best?.rating ?? null,
    })),
  };
}