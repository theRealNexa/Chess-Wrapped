// A fake Chess.com API for tests, that records what was asked for.
import { vi } from "vitest";
import type { ChessComGame, PlayerStats } from "../chesscom";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

export interface FakeChessCom {
  /** Every URL requested, in order */
  calls: string[];
  /** Archive months requested, e.g. ["2025/12", "2026/01"] */
  months(): string[];
  statsCalls(): number;
  /** null makes the player not exist */
  setStats(stats: PlayerStats | null): void;
  setMonth(month: string, games: ChessComGame[]): void;
  setProfile(username: string, country: string | null): void;
  /** Make requests for a profile fail with this status */
  failProfile(username: string, status: number): void;
  /** Most requests ever in flight at once */
  maxInFlight(): number;
}

export function installFakeChessCom(): FakeChessCom {
  const calls: string[] = [];
  let stats: PlayerStats | null = {};
  const months = new Map<string, ChessComGame[]>();
  const profiles = new Map<string, string | null>();
  const failing = new Map<string, number>();
  let inFlight = 0;
  let peak = 0;

  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      calls.push(url);
      peak = Math.max(peak, ++inFlight);
      await Promise.resolve();
      inFlight--;
      const path = url.replace("https://api.chess.com/pub/player/", "");
      const [name, kind, ...rest] = path.split("/");
      if (kind === "stats") return stats ? json(stats) : new Response("{}", { status: 404 });
      if (kind === "games") {
        const games = months.get(rest.join("/"));
        return games ? json({ games }) : new Response("{}", { status: 404 });
      }
      if (failing.has(name)) return json({}, failing.get(name));
      if (!profiles.has(name)) return new Response("{}", { status: 404 });
      const country = profiles.get(name);
      return json(country ? { country: `https://api.chess.com/pub/country/${country}` } : {});
    })
  );

  return {
    calls,
    months: () => calls.filter((u) => u.includes("/games/")).map((u) => u.split("/games/")[1]),
    statsCalls: () => calls.filter((u) => u.endsWith("/stats")).length,
    setStats: (s) => void (stats = s),
    setMonth: (m, g) => void months.set(m, g),
    setProfile: (u, c) => void profiles.set(u, c),
    failProfile: (u, status) => void failing.set(u, status),
    maxInFlight: () => peak,
  };
}