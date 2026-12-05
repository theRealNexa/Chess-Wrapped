import { describe, expect, test } from "vitest";
import { compareRows } from "../src/lib/compare";
import { coreSize, openingName } from "../src/lib/openings";
import { summarize } from "../src/lib/stats";
import { apiGame } from "./helpers";

const url = (slug: string) => `[ECOUrl "https://www.chess.com/openings/${slug}"]`;

describe("openings", () => {
  test("variations are grouped into their family", () => {
    expect(openingName(url("Sicilian-Defense-Open-Dragon"))).toBe("Sicilian Defense");
    expect(openingName(url("Giuoco-Piano-Game"))).toBe("Italian Game");
  });

  test("an opening that can't be identified is left out", () => {
    expect(openingName(url("Undefined"))).toBeNull();
    expect(openingName('[ECO "A00"]')).toBeNull();
  });

  test("the core stops at a drop of more than 30%", () => {
    const ranked = [100, 70, 48].map((games, i) => ({ name: `o${i}`, games }));
    expect(coreSize(ranked)).toBe(2);
  });
});

describe("comparison", () => {
  const one = summarize("me", [apiGame("2026-05-01T12:00:00Z")], {});
  const two = summarize("me", [apiGame("2026-05-01T12:00:00Z"), apiGame("2026-05-02T12:00:00Z")], {});
  const row = (label: string, a = one, b = two) => compareRows(a, b).find((r) => r.label === label)!;

  test("the bigger number leads", () => {
    expect(row("Games played").lead).toBe(1);
    expect(row("Games played", two, one).lead).toBe(0);
  });

  test("equal numbers have no leader", () => {
    expect(row("Games played", one, one).lead).toBeNull();
  });
});
