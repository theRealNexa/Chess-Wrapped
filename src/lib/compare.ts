import { fmt, fmtDuration, MODE_LABEL } from "./format";
import type { YearSummary } from "./stats";

export interface CompareRow {
  label: string;
  values: [string, string];
  lead: 0 | 1 | null; // who is ahead; null = level, or not something to win
}

function scored(label: string, a: number | null, b: number | null, show: (n: number) => string = fmt): CompareRow {
  const text = (n: number | null) => (n === null ? "—" : show(n));
  const lead = a === null || b === null || a === b ? null : a > b ? 0 : 1;
  return { label, values: [text(a), text(b)], lead };
}

/** How far above your own rating your best win was. Null if you never beat a higher-rated player. */
function upset(d: YearSummary) {
  const g = d.insights.bestWin;
  return g && g.oppRating > g.myRating ? g.oppRating - g.myRating : null;
}

/** Head-to-head rows built only from stats the recap already calculates. */
export function compareRows(a: YearSummary, b: YearSummary): CompareRow[] {
  const both = <T,>(pick: (d: YearSummary) => T): [T, T] => [pick(a), pick(b)];
  const hours = scored("Time played", ...both((d) => d.insights.playtime.seconds), fmtDuration);
  // Mark estimates the same way the story and share card do
  both((d) => d.insights.playtime.estimated).forEach((estimated, i) => {
    if (estimated) hours.values[i] = `≈${hours.values[i]}`;
  });

  const rows: CompareRow[] = [
    scored("Games played", ...both((d) => d.total.games)),
    scored("Win rate", ...both((d) => d.total.winRate), (n) => `${n}%`),
    hours,
    scored("Active days", ...both((d) => d.habits.activeDays)),
    scored("Daily streak", ...both((d) => d.insights.dailyStreak?.days ?? 0)),
    scored("Win streak", ...both((d) => d.insights.winStreak?.games ?? 0)),
    scored("Giant-killer gap", ...both(upset), (n) => `+${fmt(n)}`),
    scored("Openings tried", ...both((d) => d.repertoire?.distinct ?? 0)),
  ];

  a.modes.forEach((mode, i) => {
    const other = b.modes[i];
    if (mode.currentRating === null && other.currentRating === null) return;
    rows.push(scored(`${MODE_LABEL[mode.mode]} rating now`, mode.currentRating, other.currentRating, String));
  });

  const plain = (label: string, pick: (d: YearSummary) => string): CompareRow => ({ label, values: both(pick), lead: null });
  rows.push(
    plain("Favourite opening", (d) => d.insights.favouriteOpening?.name ?? "—"),
    plain("Main mode", (d) => (d.mostPlayed ? MODE_LABEL[d.mostPlayed] : "—")),
    plain("Style", (d) => (d.insights.style ? `${d.insights.style.tone}, ${d.insights.style.initiative.toLowerCase()}` : "—")),
  );
  return rows;
}
