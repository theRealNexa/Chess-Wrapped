import { describe, expect, it } from "vitest";
import { game, utc } from "./__fixtures__/games";
import { OPPONENT_SAMPLE } from "./insights";
import { summarize } from "./stats";

describe("opponent sample", () => {
  it("is 40 opponents", () => {
    expect(OPPONENT_SAMPLE).toBe(40);
  });

  it("is spread across the year, not just the first opponents", () => {
    const games = Array.from({ length: 120 }, (_, i) => game({ end: utc(2026, 1, 1) + i * 2 * 24 * 3600, opponent: `p${i}` }));
    const sample = summarize("tester", games, {}).insights.opponentSample;
    expect(sample).toHaveLength(40);
    const indexes = sample.map((n) => Number(n.slice(1)));
    expect(indexes[0]).toBe(0);
    expect(Math.max(...indexes)).toBeGreaterThan(110);
  });

  it("is everyone when there are fewer than 40", () => {
    const games = Array.from({ length: 12 }, (_, i) => game({ end: utc(2026, 2, 1 + i), opponent: `p${i}` }));
    expect(summarize("tester", games, {}).insights.opponentSample).toHaveLength(12);
  });
});