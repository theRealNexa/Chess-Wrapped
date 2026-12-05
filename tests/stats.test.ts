import { describe, expect, test } from "vitest";
import { summarize, withRatings } from "../src/lib/stats";
import { apiGame } from "./helpers";

describe("what counts", () => {
  test("only January to November 2026", () => {
    const summary = summarize("me", [
      apiGame("2025-12-31T12:00:00Z"),
      apiGame("2026-01-01T12:00:00Z"),
      apiGame("2026-11-30T12:00:00Z"),
      apiGame("2026-12-01T12:00:00Z"),
    ], {});
    expect(summary.total.games).toBe(2);
  });

  test("the cutoff follows the viewer's time zone", () => {
    const lateNewYear = [apiGame("2025-12-31T23:30:00Z")]; // already 2026 in Lagos
    expect(summarize("me", lateNewYear, {}, "UTC").total.games).toBe(0);
    expect(summarize("me", lateNewYear, {}, "Africa/Lagos").total.games).toBe(1);
  });

  test("variants and repeated games are left out", () => {
    const game = apiGame("2026-05-01T12:00:00Z");
    const variant = apiGame("2026-05-01T13:00:00Z", { rules: "chess960" });
    expect(summarize("me", [game, game, variant], {}).total.games).toBe(1);
  });

  test("wins, draws and losses are told apart, whatever the capitals in the username", () => {
    const summary = summarize("me", [
      apiGame("2026-05-01T12:00:00Z"),
      apiGame("2026-05-02T12:00:00Z", { result: "stalemate" }),
      apiGame("2026-05-03T12:00:00Z", { result: "resigned" }),
    ], {});
    expect(summary.total).toMatchObject({ wins: 1, draws: 1, losses: 1, winRate: 33.3 });
  });

  test("a player with no games does not crash", () => {
    const summary = summarize("me", [], {});
    expect(summary.total.games).toBe(0);
    expect(summary.insights.bestWin).toBeNull();
  });
});

test("ratings are added on top of the games, and can be refreshed", () => {
  const cached = summarize("me", [apiGame("2026-05-01T12:00:00Z")], {});
  const rating = (r: number) => withRatings(cached, { chess_blitz: { last: { rating: r } } }).modes[1];
  expect(rating(1100)).toMatchObject({ mode: "blitz", games: 1, currentRating: 1100 });
  expect(rating(1200).currentRating).toBe(1200);
  expect(cached.modes[1].currentRating).toBeNull();
});
