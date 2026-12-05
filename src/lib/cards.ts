// Share cards drawn on a canvas, so the preview is exactly the image that gets saved.
import { MIN_LOCATED, type CountriesState } from "./countries-shared";
import { fmt as n, fmtDate, fmtDuration, fmtHour, MODE_LABEL, MONTHS } from "./format";
import type { YearSummary } from "./stats";

export const CARD_STYLES = ["Board", "Headline", "Scoresheet"] as const;
export type CardStyle = (typeof CARD_STYLES)[number];

export const CARD_THEMES = [
  { name: "Walnut", bg: "#17120f", fg: "#f6efe3", accent: "#e8b04b", tile: "#2a211b" },
  { name: "Felt", bg: "#10261b", fg: "#f1f6ec", accent: "#a8d672", tile: "#1b3a2a" },
  { name: "Ivory", bg: "#f3ecdd", fg: "#1c1712", accent: "#9a4a24", tile: "#e5dac3" },
] as const;
export type CardTheme = (typeof CARD_THEMES)[number];

export const CARD_W = 1080;
export const CARD_H = 1920;

const SANS = '"Space Grotesk Variable", system-ui, sans-serif';
const MONO = '"JetBrains Mono Variable", ui-monospace, monospace';
const PIECES = '"Noto Sans Symbols 2"';
export async function loadCardFonts() {
  await Promise.all([
    document.fonts.load(`700 100px ${SANS}`),
    document.fonts.load(`500 40px ${MONO}`),
    document.fonts.load(`100px ${PIECES}`, "♞♟♛"),
  ]);
}

function facts(d: YearSummary) {
  const h = d.habits;
  const x = d.insights;
  return {
    mode: d.mostPlayed ? MODE_LABEL[d.mostPlayed] : "—",
    month: h.mostActiveMonth !== null ? MONTHS[h.mostActiveMonth] : "—",
    dailyStreak: x.dailyStreak ? `${n(x.dailyStreak.days)} day${x.dailyStreak.days === 1 ? "" : "s"}` : "—",
    winStreak: n(x.winStreak?.games ?? 0),
    playtime: x.playtime.games ? `≈${fmtDuration(x.playtime.seconds)}` : "—",
    opening: x.favouriteOpening?.name ?? "—",
    label: d.repertoire?.classification ?? "—",
    bestWin: x.bestWin,
    friend: x.bestFriend ? `@${x.bestFriend.name}` : "—",
  };
}

/** The country most opponents were located in, once enough profiles list one. */
function topCountry(c: CountriesState) {
  if (c === "loading") return "Loading…";
  return c !== "error" && c.located >= MIN_LOCATED ? c.top[0].name : "—";
}

export function drawCard(ctx: CanvasRenderingContext2D, d: YearSummary, style: CardStyle, theme: CardTheme, countries: CountriesState) {
  const f = facts(d);
  const { total, habits: h } = d;

  /** Draws text, shrinking it if it would be wider than `max`. */
  function text(s: string, x: number, y: number, size: number, o: { max?: number; color?: string; font?: string; weight?: number; align?: CanvasTextAlign } = {}) {
    const { max = CARD_W - x - 80, color = theme.fg, font = SANS, weight = 700, align = "left" } = o;
    ctx.font = `${weight} ${size}px ${font}`;
    const width = ctx.measureText(s).width;
    if (width > max) ctx.font = `${weight} ${Math.floor((size * max) / width)}px ${font}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(s, x, y);
  }
  const label = (s: string, x: number, y: number, color: string = theme.fg) =>
    text(s.toUpperCase(), x, y, 28, { font: MONO, weight: 500, color });

  function tile(x: number, y: number, w: number, hgt: number, title: string, value: string, size = 72, filled = false) {
    ctx.fillStyle = filled ? theme.accent : theme.tile;
    ctx.beginPath();
    ctx.roundRect(x, y, w, hgt, 32);
    ctx.fill();
    const color = filled ? theme.bg : theme.fg;
    label(title, x + 36, y + 62, color);
    text(value, x + 36, y + hgt - 40, size, { max: w - 72, color });
  }

  function months(y: number, height: number) {
    const max = Math.max(...h.monthly, 1);
    const w = 920 / 11;
    h.monthly.forEach((games, i) => {
      const bar = Math.max(8, (games / max) * height);
      ctx.fillStyle = i === h.mostActiveMonth ? theme.accent : theme.tile;
      ctx.fillRect(80 + i * w, y + height - bar, w - 14, bar);
      text(MONTHS[i][0], 80 + i * w + (w - 14) / 2, y + height + 42, 26, { font: MONO, weight: 500, align: "center" });
    });
  }

  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  ctx.textBaseline = "alphabetic";

  // Header and footer are shared by all styles
  text("♞", 80, 170, 120, { font: PIECES, weight: 400, color: theme.accent });
  text(`@${d.username}`, 220, 120, 52);
  label("Chess year 2026 · Jan–Nov", 220, 172);
  text("ChessWrapped", 80, 1850, 44);
  label("Chess.com public data", 640, 1848);

  const wdl = `${n(total.wins)}W · ${n(total.draws)}D · ${n(total.losses)}L`;
  const best = f.bestWin;

  // Each design features what its name promises
  if (style === "Board") {
    // The dashboard: how much you played, and how
    tile(80, 250, 920, 320, "Games played", n(total.games), 190, true);
    tile(80, 594, 448, 230, "Win rate", `${total.winRate}%`, 96);
    tile(552, 594, 448, 230, "Playtime", f.playtime, 96);
    tile(80, 848, 448, 220, "Active days", n(h.activeDays));
    tile(552, 848, 448, 220, "Game streak", f.dailyStreak);
    tile(80, 1092, 448, 200, "Main mode", f.mode, 56);
    tile(552, 1092, 448, 200, "Opening type", f.label, 56);
    tile(80, 1316, 920, 210, "Favourite opening", f.opening);
    label("Games by month", 80, 1590);
    months(1610, 130);
  } else if (style === "Headline") {
    // The news: your biggest win first. Without a win, the games played lead instead.
    text(best ? "I beat a player rated" : "This year I played", 80, 360, 70);
    text(best ? String(best.oppRating) : n(total.games), 70, 690, 360, { color: theme.accent, max: 920 });
    text(best ? `@${best.opponent}` : "games of chess.", 80, 810, 90);
    if (best) text(`${MODE_LABEL[best.mode as keyof typeof MODE_LABEL]} · I was ${best.myRating}`, 80, 900, 44, { font: MONO, weight: 500 });
    const day = h.busiestDay;
    const hour = d.insights.peakHour;
    tile(80, 960, 448, 200, "Winning streak", f.winStreak);
    tile(552, 960, 448, 200, "Win rate", `${total.winRate}%`);
    tile(80, 1180, 448, 200, "Games played", n(total.games));
    tile(552, 1180, 448, 200, day ? `Busiest day · ${n(day.games)} games` : "Busiest day", day ? fmtDate(day.date) : "—");
    tile(80, 1400, 448, 200, "Most active hour", hour ? `${fmtHour(hour.hour)}–${fmtHour((hour.hour + 1) % 24)}` : "—");
    tile(552, 1400, 448, 200, "Opponents mostly in", topCountry(countries), 64);
    tile(80, 1620, 920, 170, "Best friend", f.friend, 60);
  } else {
    // The full record, line by line
    const rows: [string, string][] = [
      ["Games", n(total.games)],
      ["Result", wdl],
      ["Win rate", `${total.winRate}%`],
      ["Best win", best ? `@${best.opponent} (${best.oppRating})` : "—"],
      ["Winning streak", f.winStreak],
      ["Game streak", f.dailyStreak],
      ["Active days", n(h.activeDays)],
      ["Playtime", f.playtime],
      ["Main mode", f.mode],
      ["Best month", f.month],
      ["Favourite opening", f.opening],
      ["Opening type", f.label],
      ["Best friend", f.friend],
    ];
    label("Scoresheet", 80, 300, theme.accent);
    rows.forEach(([name, value], i) => {
      const y = 350 + i * 108;
      if (i % 2 === 0) {
        ctx.fillStyle = theme.tile;
        ctx.fillRect(80, y, 920, 108);
      }
      text(`${i + 1}.`, 110, y + 68, 32, { font: MONO, weight: 500, color: theme.accent });
      text(name, 200, y + 70, 40, { weight: 500, max: 330 });
      text(value, 970, y + 72, 50, { align: "right", max: 420 });
    });
  }
}
