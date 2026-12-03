import { MODES, PERIOD, type ChessComGame, type Mode, type PlayerStats } from "./chesscom";

const DRAW_RESULTS = new Set([
  "agreed",
  "repetition",
  "stalemate",
  "insufficient",
  "timevsinsufficient",
  "50move",
]);

export interface Tally {
  games: number;
  wins: number;
  losses: number;
  draws: number;
}

export interface Rates {
  winRate: number;
  lossRate: number;
  drawRate: number;
}

export interface ModeSummary extends Tally {
  mode: Mode;
  // From /stats: current and all-time best. NOT limited to the reporting period.
  currentRating: number | null;
  bestRating: number | null;
}

export interface YearSummary {
  username: string;
  periodLabel: string;
  total: Tally & Rates;
  mostPlayed: Mode | null;
  modes: ModeSummary[];
}

const pct = (n: number, total: number) => (total ? Math.round((n / total) * 1000) / 10 : 0);
const empty = (): Tally => ({ games: 0, wins: 0, losses: 0, draws: 0 });

function add(t: Tally, outcome: "win" | "loss" | "draw") {
  t.games++;
  if (outcome === "win") t.wins++;
  else if (outcome === "draw") t.draws++;
  else t.losses++;
}

/** Period totals come from the game archive (source of truth), not lifetime stats. */
export function summarize(
  username: string,
  games: ChessComGame[],
  stats: PlayerStats
): YearSummary {
  const me = username.toLowerCase();
  const seen = new Set<string>();
  const total = empty();
  const byMode = Object.fromEntries(MODES.map((m) => [m, empty()])) as Record<Mode, Tally>;

  for (const g of games) {
    if (seen.has(g.url)) continue;
    seen.add(g.url);

    if (g.rules !== "chess") continue; // standard chess only, no variants
    if (g.end_time < PERIOD.start || g.end_time >= PERIOD.end) continue;
    const mode = g.time_class as Mode;
    if (!MODES.includes(mode)) continue;

    const side = g.white.username.toLowerCase() === me ? g.white : g.black;
    const outcome = side.result === "win" ? "win" : DRAW_RESULTS.has(side.result) ? "draw" : "loss";

    add(total, outcome);
    add(byMode[mode], outcome);
  }

  const modes: ModeSummary[] = MODES.map((mode) => {
    const s = stats[`chess_${mode}`];
    return {
      mode,
      ...byMode[mode],
      currentRating: s?.last?.rating ?? null,
      bestRating: s?.best?.rating ?? null,
    };
  });

  const top = [...modes].sort((a, b) => b.games - a.games)[0];

  return {
    username,
    periodLabel: PERIOD.label,
    total: {
      ...total,
      winRate: pct(total.wins, total.games),
      lossRate: pct(total.losses, total.games),
      drawRate: pct(total.draws, total.games),
    },
    mostPlayed: top && top.games > 0 ? top.mode : null,
    modes,
  };
}