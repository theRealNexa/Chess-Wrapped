import { describe, expect, test } from "vitest";
import { buildInsights, gameSeconds, longestDailyStreak } from "../src/lib/insights";
import { record } from "./helpers";

describe("streaks", () => {
  test("a missed day breaks the game streak", () => {
    expect(longestDailyStreak(["2026-03-01", "2026-03-02", "2026-03-04"])?.days).toBe(2);
  });

  test("several games on one day count as one day, across a month boundary", () => {
    const streak = longestDailyStreak(["2026-03-31", "2026-03-31", "2026-04-01"]);
    expect(streak).toEqual({ days: 2, from: "2026-03-31", to: "2026-04-01" });
  });

  test("a draw ends both winning and losing streaks", () => {
    const outcomes = ["win", "win", "draw", "win", "loss", "draw", "loss"] as const;
    const insights = buildInsights(outcomes.map((outcome) => record({ outcome })));
    expect(insights.winStreak?.games).toBe(2);
    expect(insights.lossStreak?.games).toBe(1);
  });
});

describe("notable games and opponents", () => {
  test("best win is the highest rated opponent beaten; worst loss the lowest who beat you", () => {
    const insights = buildInsights([
      record({ outcome: "win", oppRating: 1200, opponent: "strong" }),
      record({ outcome: "loss", oppRating: 1900, opponent: "stronger" }),
      record({ outcome: "loss", oppRating: 600, opponent: "weak" }),
    ]);
    expect(insights.bestWin?.opponent).toBe("strong");
    expect(insights.worstLoss?.opponent).toBe("weak");
  });

  test("best friend ignores capital letters and needs at least two games", () => {
    expect(buildInsights([record({ opponent: "solo" })]).bestFriend).toBeNull();
    const insights = buildInsights([record({ opponent: "Ada" }), record({ opponent: "ada" })]);
    expect(insights.bestFriend?.games).toBe(2);
  });

  test("endings use your result for losses and theirs for wins", () => {
    const { endings } = buildInsights([
      record({ outcome: "loss", myResult: "checkmated", oppResult: "win" }),
      record({ outcome: "win", myResult: "win", oppResult: "timeout" }),
    ]);
    expect(endings?.lost.mate).toBe(1);
    expect(endings?.won.time).toBe(1);
  });
});

describe("playtime", () => {
  const pgn = '[UTCDate "2026.03.01"]\n[UTCTime "23:59:00"]\n[EndDate "2026.03.02"]\n[EndTime "00:04:00"]\n';

  test("uses the start and end times, even past midnight", () => {
    expect(gameSeconds(pgn, "180")).toEqual({ seconds: 300, estimated: false });
  });

  test("estimates from the time control when times are missing", () => {
    expect(gameSeconds("", "180+2")?.estimated).toBe(true);
  });

  test("daily games add no playtime", () => {
    expect(buildInsights([record({ live: false, pgn })]).playtime.games).toBe(0);
  });
});
