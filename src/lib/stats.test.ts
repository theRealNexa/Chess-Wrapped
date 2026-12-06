import { describe, expect, it } from "vitest";
import { game, utc } from "./__fixtures__/games";
import { resolveTimeZone, summarize } from "./stats";

const summary = (games: Parameters<typeof summarize>[1], tz = "UTC", stats = {}) =>
  summarize("Tester", games, stats, tz);

describe("period boundaries are read on the player's own calendar", () => {
  it("counts Jan 1 through Nov 30 and nothing outside", () => {
    const s = summary([
      game({ end: utc(2025, 12, 31, 23, 59) }),
      game({ end: utc(2026, 1, 1, 0, 0) }),
      game({ end: utc(2026, 11, 30, 23, 59) }),
      game({ end: utc(2026, 12, 1, 0, 0) }),
    ]);
    expect(s.total.games).toBe(2);
  });

  it("counts a game just after New Year in Lagos, which UTC puts in December 2025", () => {
    const g = game({ end: utc(2025, 12, 31, 23, 30) }); // 00:30 on Jan 1 in Lagos
    expect(summary([g], "Africa/Lagos").total.games).toBe(1);
    expect(summary([g], "UTC").total.games).toBe(0);
  });

  it("drops a game just after Nov 30 ends in Lagos, which UTC still puts in November", () => {
    const g = game({ end: utc(2026, 11, 30, 23, 30) }); // 00:30 on Dec 1 in Lagos
    expect(summary([g], "Africa/Lagos").total.games).toBe(0);
    expect(summary([g], "UTC").total.games).toBe(1);
  });

  it("counts an evening of Nov 30 in New York, which UTC puts in the December archive", () => {
    const evening = game({ end: utc(2026, 12, 1, 1, 0) }); // 20:00 on Nov 30 in New York
    const nextDay = game({ end: utc(2026, 12, 1, 6, 0) }); // 01:00 on Dec 1 in New York
    expect(summary([evening, nextDay], "America/New_York").total.games).toBe(1);
    expect(summary([evening, nextDay], "UTC").total.games).toBe(0);
  });

  it("puts a game in the month it ended in the player's zone", () => {
    const g = game({ end: utc(2026, 3, 31, 23, 30) }); // 00:30 on Apr 1 in Lagos
    expect(summary([g], "UTC").habits.monthly[2]).toBe(1);
    expect(summary([g], "Africa/Lagos").habits.monthly[3]).toBe(1);
  });
});

describe("which games are counted", () => {
  const march = utc(2026, 3, 10, 12);

  it("counts each game once, by URL", () => {
    const a = game({ end: march, url: "https://www.chess.com/game/live/1" });
    const b = game({ end: march, url: "https://www.chess.com/game/live/1" });
    expect(summary([a, b]).total.games).toBe(1);
  });

  it("skips variants and unknown time classes", () => {
    const s = summary([
      game({ end: march, rules: "chess960" }),
      game({ end: march, timeClass: "bughouse" }),
      game({ end: march, timeClass: "bullet" }),
    ]);
    expect(s.total.games).toBe(1);
    expect(s.modes.find((m) => m.mode === "bullet")?.games).toBe(1);
  });

  it("works out which side the player was on, whatever the capitalisation", () => {
    const s = summarize(
      "TESTER",
      [game({ end: march, me: "tester", asWhite: true }), game({ end: march, me: "Tester", asWhite: false, result: "resigned" })],
      {}
    );
    expect(s.habits.white.games).toBe(1);
    expect(s.habits.black.games).toBe(1);
    expect(s.habits.black.losses).toBe(1);
  });
});

describe("results", () => {
  const march = utc(2026, 3, 10, 12);

  it("sorts result codes into wins, draws and losses", () => {
    const codes = ["win", "agreed", "repetition", "stalemate", "insufficient", "timevsinsufficient", "50move", "resigned", "checkmated", "timeout", "abandoned"];
    const s = summary(codes.map((result) => game({ end: march, result })));
    expect(s.total).toMatchObject({ games: 11, wins: 1, draws: 6, losses: 4 });
  });

  it("rounds rates to one decimal place", () => {
    const s = summary([game({ end: march }), game({ end: march, result: "resigned" }), game({ end: march, result: "resigned" })]);
    expect(s.total.winRate).toBe(33.3);
    expect(s.total.lossRate).toBe(66.7);
    expect(s.total.drawRate).toBe(0);
  });

  it("has zero rates, not NaN, with no games", () => {
    const s = summary([]);
    expect(s.total).toMatchObject({ games: 0, winRate: 0, lossRate: 0, drawRate: 0 });
    expect(s.mostPlayed).toBeNull();
    expect(s.insights.firstGame).toBeNull();
  });

  it("names the most played mode", () => {
    const s = summary([
      game({ end: march, timeClass: "rapid" }),
      game({ end: march, timeClass: "rapid" }),
      game({ end: march, timeClass: "blitz" }),
    ]);
    expect(s.mostPlayed).toBe("rapid");
  });
});

describe("ratings", () => {
  it("takes current and best ratings from the stats, not the games", () => {
    const s = summary([], "UTC", { chess_blitz: { last: { rating: 1650 }, best: { rating: 1720 } } });
    const blitz = s.modes.find((m) => m.mode === "blitz");
    expect(blitz).toMatchObject({ currentRating: 1650, bestRating: 1720 });
    expect(s.modes.find((m) => m.mode === "bullet")).toMatchObject({ currentRating: null, bestRating: null });
  });
});

describe("habits", () => {
  it("counts active days and the busiest day in the player's zone", () => {
    const s = summary([
      game({ end: utc(2026, 5, 1, 10) }),
      game({ end: utc(2026, 5, 1, 11) }),
      game({ end: utc(2026, 5, 3, 11) }),
    ]);
    expect(s.habits.activeDays).toBe(2);
    expect(s.habits.avgPerActiveDay).toBe(1.5);
    expect(s.habits.busiestDay).toEqual({ date: "2026-05-01", games: 2 });
  });

  it("buckets the hour into night, morning, afternoon and evening", () => {
    const s = summary([5, 6, 12, 18, 23].map((h) => game({ end: utc(2026, 5, 1, h) })));
    expect(s.habits.timeOfDay.map((t) => t.games)).toEqual([1, 1, 1, 2]);
  });

  it("lists the three most played time controls", () => {
    const s = summary([
      game({ end: utc(2026, 5, 1), timeControl: "180+2" }),
      game({ end: utc(2026, 5, 1), timeControl: "180+2" }),
      game({ end: utc(2026, 5, 1), timeControl: "600" }),
      game({ end: utc(2026, 5, 1), timeControl: "30" }),
      game({ end: utc(2026, 5, 1), timeControl: "60" }),
    ]);
    expect(s.habits.timeControls).toHaveLength(3);
    expect(s.habits.timeControls[0]).toEqual({ control: "3+2", games: 2 });
    expect(s.habits.mostPlayedControl).toBe("3+2");
  });

  it("writes time controls in plain words", () => {
    const controls = (timeControl: string, timeClass = "blitz") =>
      summary([game({ end: utc(2026, 5, 1), timeControl, timeClass })]).habits.mostPlayedControl;
    expect(controls("600")).toBe("10 min");
    expect(controls("30")).toBe("30 sec");
    expect(controls("60")).toBe("1 min");
    expect(controls("180+2")).toBe("3+2");
    expect(controls("1/259200", "daily")).toBe("3 days/move");
    expect(controls("1/86400", "daily")).toBe("1 day/move");
  });
});

describe("insights built from the games", () => {
  it("picks the best win and worst loss by opponent rating, using the rating in that game", () => {
    const s = summary([
      game({ end: utc(2026, 4, 1), opponent: "a", oppRating: 1800 }),
      game({ end: utc(2026, 4, 2), opponent: "b", oppRating: 2000 }),
      game({ end: utc(2026, 4, 3), opponent: "c", oppRating: 1200, result: "resigned" }),
      game({ end: utc(2026, 4, 4), opponent: "d", oppRating: 1400, result: "resigned" }),
    ]);
    expect(s.insights.bestWin?.opponent).toBe("b");
    expect(s.insights.worstLoss?.opponent).toBe("c");
  });

  it("names a best friend only after at least two games against the same opponent", () => {
    const once = summary([game({ end: utc(2026, 4, 1), opponent: "Solo" })]);
    expect(once.insights.bestFriend).toBeNull();
    const twice = summary([
      game({ end: utc(2026, 4, 1), opponent: "Pal" }),
      game({ end: utc(2026, 4, 2), opponent: "pal", result: "resigned" }),
      game({ end: utc(2026, 4, 3), opponent: "Other" }),
    ]);
    expect(twice.insights.bestFriend).toMatchObject({ games: 2, wins: 1, losses: 1 });
  });

  it("leaves daily games out of playtime", () => {
    const s = summary([
      game({ end: utc(2026, 4, 1), timeControl: "600" }),
      game({ end: utc(2026, 4, 2), timeControl: "1/259200", timeClass: "daily" }),
    ]);
    expect(s.insights.playtime.games).toBe(1);
  });

  it("lists each opponent once, lower-cased, for the countries lookup", () => {
    const s = summary([
      game({ end: utc(2026, 4, 1), opponent: "Pal" }),
      game({ end: utc(2026, 4, 2), opponent: "pal" }),
      game({ end: utc(2026, 4, 3), opponent: "Other" }),
    ]);
    expect(s.insights.opponents).toBe(2);
    expect(s.insights.opponentSample.sort()).toEqual(["other", "pal"]);
  });

  it("recognises openings from the eco field", () => {
    const s = summary([game({ end: utc(2026, 4, 1), eco: "https://www.chess.com/openings/Sicilian-Defense-Najdorf" })]);
    expect(s.insights.favouriteOpening?.name).toBe("Sicilian Defense");
    expect(s.repertoire?.distinct).toBe(1);
  });
});

describe("resolveTimeZone", () => {
  it("keeps a valid zone and falls back to UTC otherwise", () => {
    expect(resolveTimeZone("Africa/Lagos")).toBe("Africa/Lagos");
    expect(resolveTimeZone("Not/AZone")).toBe("UTC");
    expect(resolveTimeZone("")).toBe("UTC");
    expect(resolveTimeZone(null)).toBe("UTC");
    expect(resolveTimeZone(undefined)).toBe("UTC");
  });
});