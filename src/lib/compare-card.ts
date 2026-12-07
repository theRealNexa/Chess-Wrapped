// The comparison as one shareable image, in the same themes and fonts as the recap cards.
import { CARD_H, CARD_W, type CardTheme } from "./cards";
import type { CompareRow } from "./compare";

const SANS = '"Space Grotesk Variable", system-ui, sans-serif';
const MONO = '"JetBrains Mono Variable", ui-monospace, monospace';

export function drawCompareCard(
  ctx: CanvasRenderingContext2D,
  names: [string, string],
  score: [number, number],
  rows: CompareRow[],
  theme: CardTheme
) {
  /** Centred text, shrunk if it would be wider than `max`. */
  function text(s: string, x: number, y: number, size: number, max: number, color: string = theme.fg, font = SANS, weight = 700) {
    ctx.font = `${weight} ${size}px ${font}`;
    const width = ctx.measureText(s).width;
    if (width > max) ctx.font = `${weight} ${Math.floor((size * max) / width)}px ${font}`;
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.fillText(s, x, y);
  }
  const small = (s: string, x: number, y: number, max: number, color: string = theme.fg) =>
    text(s.toUpperCase(), x, y, 26, max, color, MONO, 500);

  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  small("Head to head · Jan–Nov 2026", CARD_W / 2, 110, 920, theme.accent);

  // Each player's name and score; the higher score is filled
  [0, 1].forEach((side) => {
    const x = side === 0 ? 80 : 560;
    const winner = score[side] > score[1 - side];
    ctx.fillStyle = winner ? theme.accent : theme.tile;
    ctx.beginPath();
    ctx.roundRect(x, 160, 440, 260, 32);
    ctx.fill();
    const color = winner ? theme.bg : theme.fg;
    text(`@${names[side]}`, x + 220, 232, 46, 390, color);
    text(String(score[side]), x + 220, 382, 140, 390, color);
  });

  // Rows share the space between the header and the footer
  const top = 460;
  const height = Math.min(100, 1300 / rows.length);
  rows.forEach((row, i) => {
    const y = top + i * height;
    if (i % 2 === 0) {
      ctx.fillStyle = theme.tile;
      ctx.fillRect(80, y, 920, height);
    }
    const base = y + height / 2 + 14;
    text(row.values[0], 230, base, 42, 280, row.lead === 0 ? theme.accent : theme.fg);
    small(row.label, CARD_W / 2, base - 5, 290);
    text(row.values[1], 850, base, 42, 280, row.lead === 1 ? theme.accent : theme.fg);
  });

  text("BoardReviewed", CARD_W / 2, 1850, 44, 920);
}