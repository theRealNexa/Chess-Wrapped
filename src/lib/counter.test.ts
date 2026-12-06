import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readWrappedCount, recordWrapped } from "./counter";

const fetchMock = vi.fn<typeof fetch>();
const ok = (result: unknown) => new Response(JSON.stringify({ result }), { status: 200 });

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
  it("adds the lower-cased name to the set", async () => {
    fetchMock.mockResolvedValueOnce(ok(1));
    await recordWrapped("  SomeOne ");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://example.upstash.io");
    expect(JSON.parse(String(init?.body))).toEqual(["SADD", "boardreview:players", "someone"]);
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
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual(["SCARD", "boardreview:players"]);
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