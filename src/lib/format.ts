export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const MODE_LABEL = { bullet: "Bullet", blitz: "Blitz", rapid: "Rapid", daily: "Daily" } as const;

export const fmt = (n: number) => n.toLocaleString("en-US");

/** "2026-03-14" -> "Mar 14" */
export function fmtDate(iso: string) {
  const [, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1].slice(0, 3)} ${d}`;
}

/** 0 -> "12am", 15 -> "3pm" */
export const fmtHour = (h: number) => `${h % 12 || 12}${h % 24 < 12 ? "am" : "pm"}`;

export function fmtDuration(seconds: number) {
  const minutes = Math.round(seconds / 60);
  return minutes < 60 ? `${minutes} min` : `${fmt(Math.round(minutes / 60))} hrs`;
}
