import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readRecentPlayers, readWrappedCount, recordWrapped } from "./counter";

const fetchMock = vi.fn<typeof fetch>();
const ok = (result: unknown) => new Response(JSON.stringify({ result }), { status: 200 });
const bodyOf = (call: number) => JSON.parse(String(fetchMock.mock.calls[call][1]?.body));

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.upstash.io/");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-token");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  fetchMock.mockReset();
});

describe("recordWrapped", () => {
  it("adds the lower-cased name to the set and the front of the recent list, in one request", async () => {
    fetchMock.mockResolvedValueOnce(new Response("[]", { status: 200 }));
    await recordWrapped("  SomeOne ");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://example.upstash.io/pipeline");
    expect(bodyOf(0)).toEqual([
      ["SADD", "boardreview:players", "someone"],
      ["LREM", "boardreview:recent", "0", "someone"],
      ["LPUSH", "boardreview:recent", "someone"],
      ["LTRIM", "boardreview:recent", "0", "9"],
    ]);
    expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer test-token");
  });

  it("ignores names that are not valid usernames", async () => {
    await recordWrapped("no");
    await recordWrapped("has space");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does nothing without credentials", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    await recordWrapped("someone");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not throw when Upstash is down", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
    await expect(recordWrapped("someone")).resolves.toBeUndefined();
  });
});

describe("readWrappedCount", () => {
  it("returns the size of the set", async () => {
    fetchMock.mockResolvedValueOnce(ok(42));
    expect(await readWrappedCount()).toBe(42);
    expect(fetchMock.mock.calls[0][0]).toBe("https://example.upstash.io");
    expect(bodyOf(0)).toEqual(["SCARD", "boardreview:players"]);
  });

  it("returns null on an error response", async () => {
    fetchMock.mockResolvedValueOnce(new Response("{}", { status: 401 }));
    expect(await readWrappedCount()).toBeNull();
  });

  it("returns null without credentials", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    expect(await readWrappedCount()).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("readRecentPlayers", () => {
  it("returns the list, newest first", async () => {
    fetchMock.mockResolvedValueOnce(ok(["newest", "older"]));
    expect(await readRecentPlayers()).toEqual(["newest", "older"]);
    expect(bodyOf(0)).toEqual(["LRANGE", "boardreview:recent", "0", "9"]);
  });

  it("drops anything that is not a valid username", async () => {
    fetchMock.mockResolvedValueOnce(ok(["fine_name", "<b>bad</b>", 5]));
    expect(await readRecentPlayers()).toEqual(["fine_name"]);
  });

  it("returns an empty list on an error or without credentials", async () => {
    fetchMock.mockResolvedValueOnce(new Response("{}", { status: 500 }));
    expect(await readRecentPlayers()).toEqual([]);
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    expect(await readRecentPlayers()).toEqual([]);
  });
});