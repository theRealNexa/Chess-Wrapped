import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => import("./__fixtures__/next-cache"));

import { registered } from "./__fixtures__/next-cache";

let stableCache: typeof import("./cache").stableCache;

beforeEach(async () => {
  registered.length = 0;
  vi.resetModules();
  ({ stableCache } = await import("./cache"));
});

describe("stableCache", () => {
  it("gives the key only the name, whatever the function's own text", () => {
    // Two functions that read differently, as the same function does in two bundles
    const inPage = async (a: string) => `page ${a}`;
    const inRoute = async (a: string) => {
      const marker = "different compiled text";
      return `route ${a} ${marker}`;
    };
    stableCache("same-name", inPage, 60);
    stableCache("same-name", inRoute, 60);
    stableCache("other-name", inPage, 60);

    const [a, b, c] = registered.map((r) => String(r.cb));
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(String(inPage)).not.toBe(String(inRoute));
  });

  it("passes the name as the key part and the lifetime through", () => {
    stableCache("my-cache-v3", async () => 1, 1234);
    expect(registered[0].keyParts).toEqual(["my-cache-v3"]);
    expect(registered[0].revalidate).toBe(1234);
  });

  it("still calls the function with its arguments and returns the result", async () => {
    const cached = stableCache("sum", async (a: number, b: number) => a + b, 60);
    expect(await cached(2, 3)).toBe(5);
  });
});