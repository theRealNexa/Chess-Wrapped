import { MODES, PERIOD, type ChessComGame, type Mode, type PlayerStats } from "./chesscom";
import { buildInsights, type GameRecord, type Insights } from "./insights";
import { analyseRepertoire, openingName, type Repertoire } from "./openings";

const DRAW_RESULTS = new Set([
  "agreed",
  "repetition",
  "stalemate",
  "insufficient",
  "timevsinsufficient",
  "50move",
]);

// The reporting period is Jan 1 - Nov 30, 2026 on the player's own calendar (inclusive).
const PERIOD_START = "2026-01-01";
const PERIOD_END = "2026-11-30";

const TIME_OF_DAY = [
  { label: "Night", range: "12am–6am" },
  { label: "Morning", range: "6am–12pm" },
  { label: "Afternoon", range: "12pm–6pm" },
  { label: "Evening", range: "6pm–12am" },
];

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

export interface Habits {
  timeZone: string;
  activeDays: number;
  avgPerActiveDay: number;
  monthly: number[]; // index 0..10 = Jan..Nov
  mostActiveMonth: number | null; // 0-based index
  busiestDay: { date: string; games: number } | null; // date = YYYY-MM-DD
  byWeekday: number[]; // index 0 = Sunday
  mostActiveWeekday: number | null;
  timeOfDay: { label: string; range: string; games: number }[];
  mostActiveTimeOfDay: number | null; // index into timeOfDay
  white: Tally & Rates;
  black: Tally & Rates;
  timeControls: { control: string; games: number }[]; // top 3
  mostPlayedControl: string | null;
}

export interface YearSummary {
  username: string;
  periodLabel: string;
  total: Tally & Rates;
  mostPlayed: Mode | null;
  modes: ModeSummary[];
  habits: Habits;
  repertoire: Repertoire | null;
  insights: Insights;
}

const pct = (n: number, total: number) => (total ? Math.round((n / total) * 1000) / 10 : 0);
const empty = (): Tally => ({ games: 0, wins: 0, losses: 0, draws: 0 });

function withRates(t: Tally): Tally & Rates {
  return {
    ...t,
    winRate: pct(t.wins, t.games),
    lossRate: pct(t.losses, t.games),
    drawRate: pct(t.draws, t.games),
  };
}

function add(t: Tally, outcome: "win" | "loss" | "draw") {
  t.games++;
  if (outcome === "win") t.wins++;
  else if (outcome === "draw") t.draws++;
  else t.losses++;
}

function argmax(values: number[]): number | null {
  let best = 0;
  let idx: number | null = null;
  values.forEach((v, i) => {
    if (v > best) {
      best = v;
      idx = i;
    }
  });
  return idx;
}

/** Falls back to UTC if the zone is missing or not a valid IANA name. */
export function resolveTimeZone(tz?: string | null): string {
  if (!tz) return "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz;
  } catch {
    return "UTC";
  }
}

function makeLocalizer(timeZone: string) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  });
  return (epochSeconds: number) => {
    const p: Record<string, string> = {};
    for (const part of fmt.formatToParts(new Date(epochSeconds * 1000))) p[part.type] = part.value;
    const y = Number(p.year);
    const m = Number(p.month);
    const d = Number(p.day);
    return {
      date: `${p.year}-${p.month}-${p.day}`,
      month: m, // 1..12
      hour: Number(p.hour) % 24,
      weekday: new Date(Date.UTC(y, m - 1, d)).getUTCDay(),
    };
  };
}

const trim = (n: number) => String(Math.round(n * 10) / 10);

/** "600" -> "10 min", "180+2" -> "3+2", "1/259200" -> "3 days/move". */
function formatControl(tc?: string): string {
  if (!tc) return "Unknown";
  if (tc.includes("/")) {
    const days = Number(tc.split("/")[1]) / 86400;
    if (!Number.isFinite(days) || days <= 0) return "Daily";
    return `${trim(days)} day${days === 1 ? "" : "s"}/move`;
  }
  const [b, i] = tc.split("+");
  const base = Number(b);
  const inc = i ? Number(i) : 0;
  if (!Number.isFinite(base)) return "Unknown";
  const baseLabel = base < 60 ? `${base}s` : trim(base / 60);
  if (inc) return `${baseLabel}+${inc}`;
  return base < 60 ? `${base} sec` : `${baseLabel} min`;
}

/**
 * Period totals come from the game archive (source of truth), not lifetime stats.
 * Days, months and times of day are read in `timeZone` (defaults to UTC).
 */
export function summarize(
  username: string,
  games: ChessComGame[],
  stats: PlayerStats,
  timeZone = "UTC"
): YearSummary {
  const me = username.toLowerCase();
  const local = makeLocalizer(timeZone);
  const seen = new Set<string>();

  const total = empty();
  const byMode = Object.fromEntries(MODES.map((m) => [m, empty()])) as Record<Mode, Tally>;
  const white = empty();
  const black = empty();
  const monthly = Array<number>(11).fill(0);
  const byWeekday = Array<number>(7).fill(0);
  const byTimeOfDay = Array<number>(4).fill(0);
  const perDay = new Map<string, number>();
  const controls = new Map<string, number>();
  const openings = new Map<string, number>();
  const records: GameRecord[] = [];

  for (const g of games) {
    if (seen.has(g.url)) continue;
    seen.add(g.url);

    if (g.rules !== "chess") continue; // standard chess only, no variants
    const mode = g.time_class as Mode;
    if (!MODES.includes(mode)) continue;

    const when = local(g.end_time);
    if (when.date < PERIOD_START || when.date > PERIOD_END) continue;

    const isWhite = g.white.username.toLowerCase() === me;
    const side = isWhite ? g.white : g.black;
    const outcome = side.result === "win" ? "win" : DRAW_RESULTS.has(side.result) ? "draw" : "loss";

    add(total, outcome);
    add(byMode[mode], outcome);
    add(isWhite ? white : black, outcome);

    monthly[when.month - 1]++;
    byWeekday[when.weekday]++;
    byTimeOfDay[Math.floor(when.hour / 6)]++;
    perDay.set(when.date, (perDay.get(when.date) ?? 0) + 1);
    const control = formatControl(g.time_control);
    controls.set(control, (controls.get(control) ?? 0) + 1);
    const opening = openingName(g.pgn, g.eco);
    if (opening) openings.set(opening, (openings.get(opening) ?? 0) + 1);

    const rival = isWhite ? g.black : g.white;
    records.push({
      endTime: g.end_time,
      date: when.date,
      month: when.month,
      hour: when.hour,
      outcome,
      isWhite,
      live: mode !== "daily",
      mode,
      url: g.url,
      timeControl: g.time_control ?? "",
      opponent: rival.username,
      myRating: side.rating,
      oppRating: rival.rating,
      myResult: side.result,
      oppResult: rival.result,
      opening,
      pgn: g.pgn ?? "",
    });
  }

  const modes: ModeSummary[] = MODES.map((mode) => ({ mode, ...byMode[mode], currentRating: null, bestRating: null }));
  const top = [...modes].sort((a, b) => b.games - a.games)[0];

  let busiestDay: Habits["busiestDay"] = null;
  for (const [date, count] of perDay) {
    if (!busiestDay || count > busiestDay.games) busiestDay = { date, games: count };
  }

  const topControls = [...controls.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([control, count]) => ({ control, games: count }));

  const activeDays = perDay.size;

  const summary: YearSummary = {
    username,
    periodLabel: PERIOD.label,
    total: withRates(total),
    mostPlayed: top && top.games > 0 ? top.mode : null,
    modes,
    repertoire: analyseRepertoire(openings),
    insights: buildInsights(records),
    habits: {
      timeZone,
      activeDays,
      avgPerActiveDay: activeDays ? Math.round((total.games / activeDays) * 10) / 10 : 0,
      monthly,
      mostActiveMonth: argmax(monthly),
      busiestDay,
      byWeekday,
      mostActiveWeekday: argmax(byWeekday),
      timeOfDay: TIME_OF_DAY.map((t, i) => ({ ...t, games: byTimeOfDay[i] })),
      mostActiveTimeOfDay: argmax(byTimeOfDay),
      white: withRates(white),
      black: withRates(black),
      timeControls: topControls,
      mostPlayedControl: topControls[0]?.control ?? null,
    },
  };
  return withRatings(summary, stats);
}

/** Adds current and best ratings, which come from /stats and not from the games. */
export function withRatings(summary: YearSummary, stats: PlayerStats): YearSummary {
  return {
    ...summary,
    modes: summary.modes.map((m) => {
      const s = stats[`chess_${m.mode}`];
      return { ...m, currentRating: s?.last?.rating ?? null, bestRating: s?.best?.rating ?? null };
    }),
  };
}
