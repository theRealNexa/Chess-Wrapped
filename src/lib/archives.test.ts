import { describe, expect, it } from "vitest";
import { game, utc } from "./__fixtures__/games";
import { archiveMonths, type ChessComGame } from "./chesscom";
import { summarize } from "./stats";

// The reduced archive list must never drop a game the review counts. This builds games
// around both edges of the period (every half hour, so half-hour zones are covered),
// files each in the archive its UTC month puts it in, and checks that reading only the
// months archiveMonths() names gives exactly the same summary as reading every month.

const HALF_HOUR = 30 * 60;
const range = (from: number, to: number) => Array.from({ length: Math.ceil((to - from) / HALF_HOUR) }, (_, i) => from + i * HALF_HOUR);

const edgeTimes = [
  ...range(utc(2025, 12, 30), utc(2026, 1, 3)), // New Year
  ...range(utc(2026, 11, 29), utc(2026, 12, 3)), // end of November
  ...range(utc(2026, 5, 31), utc(2026, 6, 2)), // an ordinary month boundary
];

const archiveOf = (g: ChessComGame) => {
  const d = new Date(g.end_time * 1000);
  return `${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};

const zones = [
  "UTC",
  "Europe/London",
  "Africa/Lagos",
  "Europe/Paris",
  "Europe/Moscow",
  "Asia/Kolkata",
  "Asia/Kathmandu",
  "Asia/Tokyo",
  "Australia/Adelaide",
  "Pacific/Auckland",
  "Pacific/Kiritimati",
  "Atlantic/Azores",
  "America/Sao_Paulo",
  "America/St_Johns",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "Pacific/Honolulu",
  "Pacific/Pago_Pago",
];

describe("archiveMonths loses no games", () => {
  const all = edgeTimes.map((end) => game({ end, url: `https://www.chess.com/game/live/${end}` }));

  it.each(zones)("%s", (zone) => {
    const wanted = new Set(archiveMonths(zone));
    const fromWantedMonths = all.filter((g) => wanted.has(archiveOf(g)));
    expect(fromWantedMonths.length).toBeLessThan(all.length); // it really does skip something
    expect(summarize("tester", fromWantedMonths, {}, zone)).toEqual(summarize("tester", all, {}, zone));
  });

  it("would lose games if the wrong December were skipped", () => {
    // Guards the test itself: it must be able to fail.
    const lagos = new Set(archiveMonths("Africa/Lagos").filter((m) => m !== "2025/12"));
    const missing = all.filter((g) => lagos.has(archiveOf(g)));
    expect(summarize("tester", missing, {}, "Africa/Lagos").total.games).toBeLessThan(
      summarize("tester", all, {}, "Africa/Lagos").total.games
    );
  });
});