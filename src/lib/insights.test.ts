import { describe, expect, it } from "vitest";
import {
  endingKind,
  gameSeconds,
  longestDailyStreak,
  longestLossStreak,
  longestWinStreak,
  spread,
  type Outcome,
} from "./insights";

const run = (outcomes: Outcome[]) =>
  outcomes.map((outcome, i) => ({ outcome, date: `2026-03-${String(i + 1).padStart(2, "0")}` }));

describe("longestDailyStreak", () => {
  it("returns null with no games", () => {
    expect(longestDailyStreak([])).toBeNull();
  });

  it("finds the longest run of consecutive days, ignoring repeats and order", () => {
    const dates = ["2026-03-06", "2026-03-01", "2026-03-02", "2026-03-02", "2026-03-04", "2026-03-05"];
    expect(longestDailyStreak(dates)).toEqual({ days: 3, from: "2026-03-04", to: "2026-03-06" });
  });

  it("counts across a month boundary", () => {
    expect(longestDailyStreak(["2026-01-31", "2026-02-01"])).toEqual({ days: 2, from: "2026-01-31", to: "2026-02-01" });
  });

  it("keeps the earlier run when two are the same length", () => {
    expect(longestDailyStreak(["2026-03-01", "2026-03-02", "2026-03-10", "2026-03-11"])).toEqual({
      days: 2,
      from: "2026-03-01",
      to: "2026-03-02",
    });
  });
});

describe("win and loss streaks", () => {
  it("finds the longest run of one outcome", () => {
    const games = run(["win", "win", "loss", "win", "win", "win", "loss"]);
    expect(longestWinStreak(games)).toEqual({ games: 3, from: "2026-03-04", to: "2026-03-06" });
    expect(longestLossStreak(games)).toEqual({ games: 1, from: "2026-03-03", to: "2026-03-03" });
  });

  it("ends a streak on a draw, for both kinds", () => {
    expect(longestWinStreak(run(["win", "win", "draw", "win"]))?.games).toBe(2);
    expect(longestLossStreak(run(["loss", "draw", "loss", "loss"]))?.games).toBe(2);
  });

  it("returns null when there is no such outcome", () => {
    expect(longestWinStreak(run(["loss", "draw"]))).toBeNull();
    expect(longestLossStreak([])).toBeNull();
  });
});

describe("endingKind", () => {
  it("maps Chess.com result codes", () => {
    expect(endingKind("resigned")).toBe("resign");
    expect(endingKind("checkmated")).toBe("mate");
    expect(endingKind("timeout")).toBe("time");
    expect(endingKind("abandoned")).toBe("other");
    expect(endingKind("win")).toBe("other");
  });
});

describe("gameSeconds", () => {
  const pgn = (start: string, end: string, endDate = "2026.03.14") =>
    `[UTCDate "2026.03.14"]\n[UTCTime "${start}"]\n[EndDate "${endDate}"]\n[EndTime "${end}"]\n\n1. e4 e5 1-0`;

  it("uses the PGN start and end times", () => {
    expect(gameSeconds(pgn("10:00:00", "10:05:30"), "300")).toEqual({ seconds: 330, estimated: false });
  });

  it("works across midnight", () => {
    expect(gameSeconds(pgn("23:58:00", "00:02:00", "2026.03.15"), "600")).toEqual({ seconds: 240, estimated: false });
  });

  it("estimates from the time control when the PGN has no times", () => {
    // 2 sides x (180 + 40 moves x 2s) x 60%
    expect(gameSeconds("", "180+2")).toEqual({ seconds: 312, estimated: true });
  });

  it("estimates when the end is before the start", () => {
    expect(gameSeconds(pgn("10:05:00", "10:00:00"), "300")?.estimated).toBe(true);
  });

  it("estimates when the game would have lasted over 6 hours", () => {
    expect(gameSeconds(pgn("10:00:00", "16:00:01"), "300")?.estimated).toBe(true);
  });

  it("returns null when neither is usable, such as a daily time control", () => {
    expect(gameSeconds("", "1/259200")).toBeNull();
    expect(gameSeconds("", "")).toBeNull();
  });
});

describe("spread", () => {
  it("returns short lists unchanged", () => {
    const items = [1, 2, 3];
    expect(spread(items, 5)).toBe(items);
    expect(spread(items, 3)).toBe(items);
  });

  it("picks evenly across the whole list", () => {
    const items = Array.from({ length: 250 }, (_, i) => i);
    const picked = spread(items, 100);
    expect(picked).toHaveLength(100);
    expect(picked[0]).toBe(0);
    expect(picked[1]).toBe(2);
    expect(picked.at(-1)).toBe(247);
    expect(new Set(picked).size).toBe(100);
  });
});