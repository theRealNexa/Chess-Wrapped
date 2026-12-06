import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { game, utc } from "./__fixtures__/games";
import { installFakeChessCom, type FakeChessCom } from "./__fixtures__/chesscom-api";
import { registered } from "./__fixtures__/next-cache";
import { pgn } from "./__fixtures__/pgn";
import { isFinalMonth, slimGame, slimPgn } from "./games";
import type { ChessComGame } from "./chesscom";
import { summarize } from "./stats";

vi.mock("next/cache", () => import("./__fixtures__/next-cache"));

let games: typeof import("./games");
let fake: FakeChessCom;
const DEC_6 = Date.UTC(2026, 11, 6);

beforeEach(async () => {
  registered.length = 0;
  vi.resetModules();
  games = await import("./games");
  fake = installFakeChessCom();
});

afterEach(() => vi.unstubAllGlobals());

describe("slimPgn", () => {
  it("keeps only the tags the numbers read, and drops the moves", () => {
    const slim = slimPgn(
      pgn({ start: "10:00:00", end: "10:05:30", eco: "B90", ecoUrl: "https://www.chess.com/openings/Sicilian-Defense-Najdorf" })
    )!;
    expect(slim.split("\n")).toEqual([
      '[UTCDate "2026.03.14"]',
      '[UTCTime "10:00:00"]',
      '[EndDate "2026.03.14"]',
      '[EndTime "10:05:30"]',
      '[ECO "B90"]',
      '[ECOUrl "https://www.chess.com/openings/Sicilian-Defense-Najdorf"]',
    ]);
  });

  it("copes with Windows line endings, an empty PGN and a missing one", () => {
    expect(slimPgn('[Event "x"]\r\n[ECO "A02"]\r\n\r\n1. f4')).toBe('[ECO "A02"]');
    expect(slimPgn("")).toBe("");
    expect(slimPgn(undefined)).toBeUndefined();
  });
});

describe("slimGame", () => {
  it("drops fields nothing reads and makes the game much smaller", () => {
    const raw = {
      ...game({ end: utc(2026, 3, 14), pgn: pgn({ start: "10:00:00", end: "10:05:30", eco: "B90" }) }),
      uuid: "abc",
      fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
      tcn: "mC0Kgv".repeat(40),
      accuracies: { white: 91.2, black: 80.4 },
      initial_setup: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    };
    raw.white = { ...raw.white, uuid: "u1" } as typeof raw.white;
    const slim = slimGame(raw);
    expect(Object.keys(slim).sort()).toEqual(["black", "eco", "end_time", "pgn", "rules", "time_class", "time_control", "url", "white"]);
    expect(Object.keys(slim.white).sort()).toEqual(["rating", "result", "username"]);
    expect(JSON.stringify(slim).length).toBeLessThan(JSON.stringify(raw).length / 2);
  });
});

describe("slimmed games give the same summary as full games", () => {
  const ecoUrl = "https://www.chess.com/openings/Sicilian-Defense-Najdorf-Variation";
  const full: ChessComGame[] = [
    // times and opening both from the PGN header
    game({ end: utc(2026, 3, 14, 10, 5), pgn: pgn({ start: "10:00:00", end: "10:05:30", ecoUrl }) }),
    // opening only from the ECO code in the header
    game({ end: utc(2026, 3, 15, 11), result: "resigned", pgn: pgn({ date: "2026.03.15", start: "10:50:00", end: "11:00:00", eco: "A02" }) }),
    // opening only from the eco field, no PGN times: playtime is estimated
    game({ end: utc(2026, 4, 1, 9), timeControl: "180+2", eco: "https://www.chess.com/openings/Ruy-Lopez-Berlin-Defense" }),
    // no PGN at all
    game({ end: utc(2026, 4, 2, 9), timeClass: "bullet", timeControl: "60" }),
    // daily: no usable times
    game({ end: utc(2026, 5, 3, 9), timeClass: "daily", timeControl: "1/259200", pgn: pgn({ moves: 80 }) }),
    // a game that ran past midnight
    game({ end: utc(2026, 6, 2, 0, 2), result: "checkmated", opponent: "Pal", pgn: pgn({ date: "2026.06.02", start: "23:58:00", end: "00:02:00", ecoUrl }) }),
    game({ end: utc(2026, 6, 3, 12), opponent: "pal", pgn: pgn({ date: "2026.06.03", start: "11:40:00", end: "12:00:00", ecoUrl }) }),
  ];
  const slim = full.map(slimGame);

  for (const zone of ["UTC", "Africa/Lagos", "America/New_York"]) {
    it(`in ${zone}`, () => {
      expect(summarize("tester", slim, {}, zone)).toEqual(summarize("tester", full, {}, zone));
    });
  }

  it("and the test can tell the difference: dropping the whole PGN changes the summary", () => {
    const noPgn = full.map((g) => ({ ...slimGame(g), pgn: undefined }));
    expect(summarize("tester", noPgn, {})).not.toEqual(summarize("tester", full, {}));
  });
});

describe("isFinalMonth", () => {
  it("calls a month final a day after it ends", () => {
    expect(isFinalMonth("2026/11", Date.UTC(2026, 11, 1, 12))).toBe(false);
    expect(isFinalMonth("2026/11", Date.UTC(2026, 11, 2))).toBe(true);
    expect(isFinalMonth("2026/03", DEC_6)).toBe(true);
  });

  it("never calls the current or a future month final", () => {
    expect(isFinalMonth("2026/12", DEC_6)).toBe(false);
    expect(isFinalMonth("2026/12", Date.UTC(2026, 11, 31, 23))).toBe(false);
    expect(isFinalMonth("2026/12", Date.UTC(2027, 0, 2))).toBe(true);
  });

  it("handles the end of the year", () => {
    expect(isFinalMonth("2025/12", Date.UTC(2026, 0, 1, 12))).toBe(false);
    expect(isFinalMonth("2025/12", DEC_6)).toBe(true);
  });
});

describe("cache lifetimes", () => {
  it("keeps finished months for 30 days and months in progress for 12 hours", () => {
    const life = (name: string) => registered.find((r) => r.keyParts[0] === name)?.revalidate;
    expect(life("games-month-final-v1")).toBe(30 * 24 * 3600);
    expect(life("games-month-live-v1")).toBe(12 * 3600);
  });
});

describe("getPeriodGames", () => {
  const seed = () => {
    for (const month of ["2025/12", ...Array.from({ length: 12 }, (_, i) => `2026/${String(i + 1).padStart(2, "0")}`)]) {
      fake.setMonth(month, [game({ end: utc(2026, 1, 1), url: `game-${month}` })]);
    }
  };

  it("reads each archive once, one at a time, in order", async () => {
    seed();
    const result = await games.getPeriodGames("someone", "Africa/Lagos", DEC_6);
    expect(fake.months()).toEqual(["2025/12", ...Array.from({ length: 11 }, (_, i) => `2026/${String(i + 1).padStart(2, "0")}`)]);
    expect(fake.maxInFlight()).toBe(1);
    expect(result).toHaveLength(12);
  });

  it("asks for December 2026, and not December 2025, for a player behind UTC", async () => {
    seed();
    await games.getPeriodGames("someone", "America/New_York", DEC_6);
    expect(fake.months()[0]).toBe("2026/01");
    expect(fake.months().at(-1)).toBe("2026/12");
    expect(fake.months()).toHaveLength(12);
  });

  it("asks for no December at all in UTC", async () => {
    seed();
    await games.getPeriodGames("someone", "UTC", DEC_6);
    expect(fake.months().some((m) => m.endsWith("/12"))).toBe(false);
    expect(fake.months()).toHaveLength(11);
  });

  it("reuses cached months: a second visit makes no requests", async () => {
    seed();
    await games.getPeriodGames("someone", "UTC", DEC_6);
    fake.calls.length = 0;
    await games.getPeriodGames("someone", "UTC", DEC_6);
    expect(fake.calls).toEqual([]);
  });

  it("reuses the months in another time zone, and fetches only the extra one", async () => {
    seed();
    await games.getPeriodGames("someone", "Africa/Lagos", DEC_6); // 2025/12 + 11 months
    fake.calls.length = 0;
    await games.getPeriodGames("someone", "UTC", DEC_6); // the same 11 months
    expect(fake.calls).toEqual([]);
    await games.getPeriodGames("someone", "America/New_York", DEC_6); // the 11 months + 2026/12
    expect(fake.months()).toEqual(["2026/12"]);
  });

  it("treats usernames in any case as the same player", async () => {
    seed();
    await games.getPeriodGames("SomeOne", "UTC", DEC_6);
    fake.calls.length = 0;
    await games.getPeriodGames("someone", "UTC", DEC_6);
    expect(fake.calls).toEqual([]);
  });

  it("keeps players apart", async () => {
    seed();
    await games.getPeriodGames("alice", "UTC", DEC_6);
    fake.calls.length = 0;
    await games.getPeriodGames("bob", "UTC", DEC_6);
    expect(fake.months()).toHaveLength(11);
  });

  it("skips months with no archive", async () => {
    fake.setMonth("2026/03", [game({ end: utc(2026, 3, 1), url: "only" })]);
    const result = await games.getPeriodGames("someone", "UTC", DEC_6);
    expect(result.map((g) => g.url)).toEqual(["only"]);
  });

  it("returns slimmed games", async () => {
    fake.setMonth("2026/03", [game({ end: utc(2026, 3, 1), pgn: pgn({ start: "10:00:00", end: "10:05:00" }) })]);
    const [g] = await games.getPeriodGames("someone", "UTC", DEC_6);
    expect(g.pgn).not.toContain("1. e4");
    expect(g.pgn).toContain('[UTCTime "10:00:00"]');
  });

  it("returns every game of a month too big to cache, and reads that month again next time", async () => {
    const big = Array.from({ length: 6000 }, (_, i) => game({ end: utc(2026, 3, 1) + i, url: `g${i}`, pgn: pgn({ start: "10:00:00", end: "10:05:00", ecoUrl: "https://www.chess.com/openings/Sicilian-Defense-Najdorf-Variation" }) }));
    fake.setMonth("2026/03", big);
    fake.setMonth("2026/04", [game({ end: utc(2026, 4, 1), url: "april" })]);

    const first = await games.getPeriodGames("someone", "UTC", DEC_6);
    expect(first).toHaveLength(6001);
    expect(fake.months().filter((m) => m === "2026/03")).toHaveLength(2); // once to find out, once to use
    expect(fake.months().filter((m) => m === "2026/04")).toHaveLength(1);

    fake.calls.length = 0;
    const second = await games.getPeriodGames("someone", "UTC", DEC_6);
    expect(second).toHaveLength(6001);
    expect(fake.months()).toEqual(["2026/03"]); // only the big one; April came from the cache
  });
});