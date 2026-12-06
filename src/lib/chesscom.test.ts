import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ChessComError, archiveMonths, getMonthGames, getProfile, getStats, utcOffsetMinutes } from "./chesscom";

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
    expect((init?.headers as Record<string, string>)["User-Agent"]).toContain("ChessReviewed");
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

describe("getMonthGames", () => {
  it("returns the games of one monthly archive", async () => {
    fetchMock.mockResolvedValueOnce(json({ games: [{ url: "a" }, { url: "b" }] }));
    expect(await getMonthGames("someone", "2026/03")).toHaveLength(2);
    expect(urlOf(0)).toBe("https://api.chess.com/pub/player/someone/games/2026/03");
  });

  it("returns an empty list when there is no archive for that month", async () => {
    fetchMock.mockResolvedValueOnce(new Response("{}", { status: 404 }));
    expect(await getMonthGames("someone", "2026/03")).toEqual([]);
  });
});

describe("utcOffsetMinutes", () => {
  const jan1 = Date.UTC(2026, 0, 1);
  it("reads the offset of a zone at a moment", () => {
    expect(utcOffsetMinutes("UTC", jan1)).toBe(0);
    expect(utcOffsetMinutes("Africa/Lagos", jan1)).toBe(60);
    expect(utcOffsetMinutes("Asia/Kolkata", jan1)).toBe(330);
    expect(utcOffsetMinutes("America/New_York", jan1)).toBe(-300);
  });

  it("follows daylight saving", () => {
    expect(utcOffsetMinutes("America/New_York", Date.UTC(2026, 6, 1))).toBe(-240);
    expect(utcOffsetMinutes("Europe/London", Date.UTC(2026, 6, 1))).toBe(60);
    expect(utcOffsetMinutes("Europe/London", jan1)).toBe(0);
  });
});

describe("archiveMonths", () => {
  const first = "2026/01";
  const last = "2026/11";

  it("reads January to November, and no December, for UTC and Britain in winter", () => {
    for (const zone of ["UTC", "Europe/London"]) {
      const months = archiveMonths(zone);
      expect(months).toHaveLength(11);
      expect(months[0]).toBe(first);
      expect(months.at(-1)).toBe(last);
    }
  });

  it("adds December 2025 for zones ahead of UTC", () => {
    for (const zone of ["Africa/Lagos", "Europe/Paris", "Asia/Kolkata", "Asia/Tokyo", "Pacific/Auckland", "Pacific/Kiritimati"]) {
      const months = archiveMonths(zone);
      expect(months[0], zone).toBe("2025/12");
      expect(months.at(-1), zone).toBe(last);
      expect(months, zone).toHaveLength(12);
    }
  });

  it("adds December 2026 for zones behind UTC", () => {
    for (const zone of ["America/New_York", "America/Los_Angeles", "America/Sao_Paulo", "Pacific/Honolulu"]) {
      const months = archiveMonths(zone);
      expect(months[0], zone).toBe(first);
      expect(months.at(-1), zone).toBe("2026/12");
      expect(months, zone).toHaveLength(12);
    }
  });

  it("defaults to UTC", () => {
    expect(archiveMonths()).toEqual(archiveMonths("UTC"));
  });
});