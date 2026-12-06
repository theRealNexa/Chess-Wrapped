import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installFakeChessCom, type FakeChessCom } from "./__fixtures__/chesscom-api";
import { registered } from "./__fixtures__/next-cache";

vi.mock("next/cache", () => import("./__fixtures__/next-cache"));

let countries: typeof import("./countries");
let fake: FakeChessCom;

beforeEach(async () => {
  registered.length = 0;
  vi.resetModules();
  countries = await import("./countries");
  fake = installFakeChessCom();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const profileCalls = () => fake.calls.filter((u) => !u.includes("/games/") && !u.endsWith("/stats"));

describe("getCountries", () => {
  it("counts countries, most players first, with readable names", async () => {
    for (const [name, code] of [["a", "NG"], ["b", "NG"], ["c", "US"], ["d", "NG"], ["e", "XE"], ["f", "XS"]] as const) fake.setProfile(name, code);
    const result = await countries.getCountries(["a", "b", "c", "d", "e", "f"]);
    expect(result).toMatchObject({ checked: 6, located: 6, total: 4 });
    expect(result.top[0]).toEqual({ name: "Nigeria", players: 3 });
    expect(result.top.map((t) => t.name)).toEqual(expect.arrayContaining(["United States", "England", "Scotland"]));
  });

  it("lists at most five countries but counts them all", async () => {
    const codes = ["NG", "US", "GB", "FR", "DE", "IN", "BR"];
    codes.forEach((code, i) => fake.setProfile(`p${i}`, code));
    const result = await countries.getCountries(codes.map((_, i) => `p${i}`));
    expect(result.top).toHaveLength(5);
    expect(result.total).toBe(7);
  });

  it("checks players with no country or International, but does not locate them", async () => {
    fake.setProfile("a", "NG");
    fake.setProfile("b", null);
    fake.setProfile("c", "XX");
    const result = await countries.getCountries(["a", "b", "c"]);
    expect(result).toMatchObject({ checked: 3, located: 1, total: 1 });
  });

  it("remembers a player's country: asking again makes no requests", async () => {
    fake.setProfile("a", "NG");
    fake.setProfile("b", "US");
    await countries.getCountries(["a", "b"]);
    expect(profileCalls()).toHaveLength(2);
    await countries.getCountries(["a", "b"]);
    expect(profileCalls()).toHaveLength(2);
  });

  it("remembers for 30 days", () => {
    expect(registered.find((r) => r.keyParts[0] === "profile-country-v2")?.revalidate).toBe(30 * 24 * 3600);
  });

  it("looks players up one at a time", async () => {
    for (let i = 0; i < 6; i++) fake.setProfile(`p${i}`, "NG");
    await countries.getCountries(Array.from({ length: 6 }, (_, i) => `p${i}`));
    expect(fake.maxInFlight()).toBe(1);
  });

  it("gives up after three failures in a row, and keeps what it found", async () => {
    vi.useFakeTimers();
    fake.setProfile("a", "NG");
    for (const name of ["b", "c", "d"]) fake.failProfile(name, 400);
    fake.setProfile("e", "US");
    const result = await countries.getCountries(["a", "b", "c", "d", "e"]);
    expect(result).toMatchObject({ checked: 1, located: 1 });
    expect(profileCalls().some((u) => u.endsWith("/e"))).toBe(false);
  });

  it("does not count a failure that is followed by a success", async () => {
    fake.setProfile("a", "NG");
    fake.failProfile("b", 400);
    fake.setProfile("c", "US");
    fake.setProfile("d", "US");
    const result = await countries.getCountries(["a", "b", "c", "d"]);
    expect(result.checked).toBe(3);
  });

  it("throws when no profile could be read", async () => {
    fake.failProfile("a", 400);
    await expect(countries.getCountries(["a"])).rejects.toThrow("No opponent profiles could be read");
  });

  it("returns nothing, rather than throwing, for no opponents", async () => {
    expect(await countries.getCountries([])).toEqual({ top: [], total: 0, located: 0, checked: 0 });
  });

  it("stops when the time budget runs out", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
    for (let i = 0; i < 10; i++) fake.setProfile(`p${i}`, "NG");
    const fetchMock = vi.mocked(fetch);
    const real = fetchMock.getMockImplementation()!;
    fetchMock.mockImplementation(async (...args) => {
      vi.setSystemTime(Date.now() + 10_000); // each lookup takes 10s
      return real(...args);
    });
    const result = await countries.getCountries(Array.from({ length: 10 }, (_, i) => `p${i}`));
    expect(result.checked).toBe(3); // 0s, 10s and 20s start before the 25s deadline; 30s does not
  });
});