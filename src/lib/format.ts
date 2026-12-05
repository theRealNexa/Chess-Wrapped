export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const MODE_LABEL = { bullet: "Bullet", blitz: "Blitz", rapid: "Rapid", daily: "Daily" } as const;

export const fmt = (n: number) => n.toLocaleString("en-US");

/** "2026-03-14" -> "Mar 14" */
export function fmtDate(iso: string) {
  const [, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1].slice(0, 3)} ${d}`;
}

/** "2026-03-14" -> "Saturday" */
export function fmtWeekday(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

/** "2026-03-14" -> 2 (0-based month index) */
export const monthIndex = (iso: string) => Number(iso.split("-")[1]) - 1;

/** 0 -> "12am", 15 -> "3pm" */
export const fmtHour = (h: number) => `${h % 12 || 12}${h % 24 < 12 ? "am" : "pm"}`;

export function fmtDuration(seconds: number) {
  const minutes = Math.round(seconds / 60);
  return minutes < 60 ? `${minutes} min` : `${fmt(Math.round(minutes / 60))} hrs`;
}

/** Whole minutes, for the playtime slide. */
export const toMinutes = (seconds: number) => Math.round(seconds / 60);

/** "Blitz · Mar 14 · as White" */
export function fmtGameLine(g: { mode: string; date: string; isWhite: boolean }) {
  const mode = MODE_LABEL[g.mode as keyof typeof MODE_LABEL] ?? g.mode;
  return `${mode} · ${fmtDate(g.date)} · as ${g.isWhite ? "White" : "Black"}`;
}