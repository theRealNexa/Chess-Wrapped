import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { game, utc } from "./__fixtures__/games";
import { installFakeChessCom, type FakeChessCom } from "./__fixtures__/chesscom-api";
import { registered } from "./__fixtures__/next-cache";

vi.mock("next/cache", () => import("./__fixtures__/next-cache"));

let wrapped: typeof import("./wrapped");
let fake: FakeChessCom;

beforeEach(async () => {
  registered.length = 0;
  vi.resetModules();
  wrapped = await import("./wrapped");
  fake = installFakeChessCom();
  fake.setStats({ chess_blitz: { last: { rating: 1500 }, best: { rating: 1600 } } });
  fake.setMonth("2026/03", [game({ end: utc(2026, 3, 10, 12), opponent: "pal" }), game({ end: utc(2026, 3, 11, 12), opponent: "other" })]);
});

afterEach(() => vi.unstubAllGlobals());

const blitz = (s: NonNullable<Awaited<ReturnType<typeof wrapped.getYearSummary>>>) => s.modes.find((m) => m.mode === "blitz")!;

describe("getYearSummary", () => {
  it("returns null for a player that does not exist, without reading any games", async () => {
    fake.setStats(null);
    expect(await wrapped.getYearSummary("nobody", "UTC")).toBeNull();
    expect(fake.months()).toEqual([]);
  });

  it("summarises the games and adds the current ratings", async () => {
    const summary = (await wrapped.getYearSummary("tester", "UTC"))!;
    expect(summary.total.games).toBe(2);
    expect(blitz(summary)).toMatchObject({ currentRating: 1500, bestRating: 1600 });
  });

  it("reads ratings fresh on every visit, and games only once", async () => {
    await wrapped.getYearSummary("tester", "UTC");
    const archivesAfterFirst = fake.months().length;

    fake.setStats({ chess_blitz: { last: { rating: 1555 }, best: { rating: 1600 } } });
    const second = (await wrapped.getYearSummary("tester", "UTC"))!;

    expect(blitz(second).currentRating).toBe(1555);
    expect(fake.statsCalls()).toBe(2);
    expect(fake.months()).toHaveLength(archivesAfterFirst);
  });

  it("keeps the requested capitalisation but shares the cache across it", async () => {
    const first = (await wrapped.getYearSummary("Tester", "UTC"))!;
    const months = fake.months().length;
    const second = (await wrapped.getYearSummary("tester", "UTC"))!;
    expect(first.username).toBe("Tester");
    expect(second.username).toBe("tester");
    expect(fake.months()).toHaveLength(months);
  });

  it("rebuilds the summary for another time zone from the cached months", async () => {
    await wrapped.getYearSummary("tester", "UTC");
    fake.calls.length = 0;
    const lagos = (await wrapped.getYearSummary("tester", "Africa/Lagos"))!;
    expect(lagos.total.games).toBe(2);
    // the stats lookup, plus only the extra December 2025 archive Lagos needs
    expect(fake.calls.filter((u) => !u.endsWith("/stats") && !u.endsWith("/games/2025/12"))).toEqual([]);
  });

  it("does not cache a failure", async () => {
    fake.setStats({});
    const original = globalThis.fetch;
    let fail = true;
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      if (fail && String(input).includes("/games/2026/03")) return new Response("{}", { status: 400 });
      return original(input, init);
    }));
    await expect(wrapped.getYearSummary("tester", "UTC")).rejects.toThrow();
    fail = false;
    expect((await wrapped.getYearSummary("tester", "UTC"))!.total.games).toBe(2);
  });
});

describe("getOpponentSample", () => {
  it("returns null for a player that does not exist", async () => {
    fake.setStats(null);
    expect(await wrapped.getOpponentSample("nobody", "UTC")).toBeNull();
    expect(fake.months()).toEqual([]);
  });

  it("lists the opponents", async () => {
    expect((await wrapped.getOpponentSample("tester", "UTC"))!.sort()).toEqual(["other", "pal"]);
  });

  it("shares its data with the page: the games are not downloaded again", async () => {
    await wrapped.getYearSummary("tester", "UTC"); // the page
    fake.calls.length = 0;
    await wrapped.getOpponentSample("tester", "UTC"); // the countries route
    expect(fake.months()).toEqual([]);
  });
});