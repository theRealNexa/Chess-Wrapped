// Share cards drawn on a canvas, so the preview is exactly the image that gets saved.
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
const MODE = { bullet: "Bullet", blitz: "Blitz", rapid: "Rapid", daily: "Daily" } as const;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const n = (v: number) => v.toLocaleString("en-US");

export async function loadCardFonts() {
  await Promise.all([
    document.fonts.load(`700 100px ${SANS}`),
    document.fonts.load(`500 40px ${MONO}`),
    document.fonts.load(`100px ${PIECES}`, "♞♟♛"),
  ]);
}

function facts(d: YearSummary) {
  const h = d.habits;
  const top = d.modes.find((m) => m.mode === d.mostPlayed);
  return {
    mode: d.mostPlayed ? MODE[d.mostPlayed] : "—",
    rating: top?.currentRating != null ? String(top.currentRating) : "—",
    month: h.mostActiveMonth !== null ? MONTHS[h.mostActiveMonth] : "—",
    day: h.mostActiveWeekday !== null ? WEEKDAYS[h.mostActiveWeekday] : "—",
    control: h.mostPlayedControl ?? "—",
  };
}

export function drawCard(ctx: CanvasRenderingContext2D, d: YearSummary, style: CardStyle, theme: CardTheme) {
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

  if (style === "Board") {
    tile(80, 250, 920, 340, "Games played", n(total.games), 200, true);
    tile(80, 614, 448, 270, "Win rate", `${total.winRate}%`, 110);
    tile(552, 614, 448, 270, "Main mode", f.mode, 110);
    tile(80, 908, 448, 230, `${f.mode} rating now`, f.rating);
    tile(552, 908, 448, 230, "Active days", n(h.activeDays));
    tile(80, 1162, 448, 230, "Best month", f.month);
    tile(552, 1162, 448, 230, "Best weekday", f.day);
    label("Games by month", 80, 1470);
    months(1500, 210);
  } else if (style === "Headline") {
    text("This year I played", 80, 360, 70);
    text(n(total.games), 70, 690, 360, { color: theme.accent, max: 920 });
    text("games of chess.", 80, 810, 90);
    text(`${n(total.wins)}W · ${n(total.draws)}D · ${n(total.losses)}L`, 80, 900, 44, { font: MONO, weight: 500 });
    tile(80, 990, 448, 240, "Win rate", `${total.winRate}%`, 90);
    tile(552, 990, 448, 240, "Main mode", f.mode, 90);
    tile(80, 1254, 448, 240, "Best month", f.month);
    tile(552, 1254, 448, 240, "Top time control", f.control);
    text("♜♞♝♛♚♝♞♜", CARD_W / 2, 1690, 118, { font: PIECES, weight: 400, align: "center", max: 920, color: theme.accent });
  } else {
    const rows: [string, string][] = [
      ["Games", n(total.games)],
      ["Won", n(total.wins)],
      ["Drawn", n(total.draws)],
      ["Lost", n(total.losses)],
      ["Win rate", `${total.winRate}%`],
      ["White win rate", h.white.games ? `${h.white.winRate}%` : "—"],
      ["Black win rate", h.black.games ? `${h.black.winRate}%` : "—"],
      ["Main mode", f.mode],
      ["Time control", f.control],
      ["Best month", f.month],
      ["Best weekday", f.day],
      ["Active days", n(h.activeDays)],
    ];
    label("Scoresheet", 80, 300, theme.accent);
    rows.forEach(([name, value], i) => {
      const y = 360 + i * 115;
      if (i % 2 === 0) {
        ctx.fillStyle = theme.tile;
        ctx.fillRect(80, y, 920, 115);
      }
      text(`${i + 1}.`, 110, y + 72, 32, { font: MONO, weight: 500, color: theme.accent });
      text(name, 200, y + 74, 40, { weight: 500, max: 420 });
      text(value, 970, y + 76, 52, { align: "right", max: 360 });
    });
  }
}
