import { describe, expect, it } from "vitest";
import { game, utc } from "./__fixtures__/games";
import { withRatings } from "./ratings";
import { summarize } from "./stats";

const games = [game({ end: utc(2026, 4, 1), timeClass: "blitz" }), game({ end: utc(2026, 4, 2), timeClass: "rapid" })];
const stats = {
  chess_blitz: { last: { rating: 1650 }, best: { rating: 1720 } },
  chess_rapid: { last: { rating: 1400 } },
};

describe("withRatings", () => {
  it("gives the same result as summarizing with the stats", () => {
    expect(withRatings(summarize("tester", games, {}), stats)).toEqual(summarize("tester", games, stats));
  });

  it("replaces ratings that were there before", () => {
    const old = summarize("tester", games, { chess_blitz: { last: { rating: 1000 }, best: { rating: 1100 } } });
    const fresh = withRatings(old, stats);
    expect(fresh.modes.find((m) => m.mode === "blitz")).toMatchObject({ currentRating: 1650, bestRating: 1720 });
  });

  it("clears a rating the player no longer has, and leaves the rest alone", () => {
    const base = summarize("tester", games, {});
    const result = withRatings(base, {});
    expect(result.modes.every((m) => m.currentRating === null && m.bestRating === null)).toBe(true);
    expect(result.total).toEqual(base.total);
    expect(result.insights).toBe(base.insights);
  });

  it("does not change the summary it is given", () => {
    const base = summarize("tester", games, {});
    const before = JSON.stringify(base);
    withRatings(base, stats);
    expect(JSON.stringify(base)).toBe(before);
  });
});