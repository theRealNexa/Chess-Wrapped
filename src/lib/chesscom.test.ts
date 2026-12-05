import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ChessComError, getPeriodGames, getProfile, getStats } from "./chesscom";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

const urlOf = (call: number) => String(fetchMock.mock.calls[call][0]);

describe("requests", () => {
  it("asks the public API with a User-Agent and no caching", async () => {
    fetchMock.mockResolvedValueOnce(json({ chess_blitz: {} }));
    await getStats("someone");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.chess.com/pub/player/someone/stats");
    expect(init?.cache).toBe("no-store");
    expect((init?.headers as Record<string, string>)["User-Agent"]).toContain("Chess-Wrapped");
  });

  it("returns null for a player that does not exist", async () => {
    fetchMock.mockResolvedValueOnce(new Response("{}", { status: 404 }));
    expect(await getProfile("nobody")).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("retries", () => {
  it("retries a server error and returns the later success", async () => {
    fetchMock.mockResolvedValueOnce(json({}, 503)).mockResolvedValueOnce(json({ chess_blitz: {} }));
    const result = getStats("someone");
    await vi.advanceTimersByTimeAsync(1000);
    expect(await result).toEqual({ chess_blitz: {} });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("waits 1s, then 3s, and gives up after the third try", async () => {
    fetchMock.mockImplementation(async () => json({}, 429));
    const result = getStats("someone").catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(999);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(2999);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    const error = await result;
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(error).toBeInstanceOf(ChessComError);
    expect((error as ChessComError).status).toBe(429);
  });

  it("retries a network failure", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed")).mockResolvedValueOnce(json({ country: "x/US" }));
    const result = getProfile("someone");
    await vi.advanceTimersByTimeAsync(1000);
    expect(await result).toEqual({ country: "x/US" });
  });

  it("does not retry other client errors", async () => {
    fetchMock.mockResolvedValue(json({}, 400));
    await expect(getStats("someone")).rejects.toMatchObject({ status: 400 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("getPeriodGames", () => {
  it("reads the monthly archives one at a time, in order", async () => {
    let running = 0;
    let overlap = 0;
    fetchMock.mockImplementation(async () => {
      overlap = Math.max(overlap, ++running);
      await Promise.resolve();
      running--;
      return json({ games: [] });
    });
    await getPeriodGames("someone");
    expect(overlap).toBe(1);
    const months = fetchMock.mock.calls.map((_, i) => urlOf(i).split("/games/")[1]);
    expect(months[0]).toBe("2025/12");
    expect(months[1]).toBe("2026/01");
    expect(months.at(-1)).toBe("2026/12");
    expect(months).toHaveLength(13);
  });

  it("collects games from every month and skips months with no archive", async () => {
    fetchMock.mockImplementation(async (input) => {
      const month = String(input).split("/games/")[1];
      if (month === "2026/02") return new Response("{}", { status: 404 });
      return json({ games: [{ url: `game-${month}` }] });
    });
    const games = await getPeriodGames("someone");
    expect(games).toHaveLength(12);
    expect(games.map((g) => g.url)).not.toContain("game-2026/02");
  });

  it("fails, rather than returning partial totals, when a month keeps failing", async () => {
    fetchMock.mockImplementation(async (input) =>
      String(input).endsWith("2026/05") ? json({}, 500) : json({ games: [] })
    );
    const result = getPeriodGames("someone").catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(await result).toBeInstanceOf(ChessComError);
  });
});