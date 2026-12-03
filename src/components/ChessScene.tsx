"use client";

import { useEffect, useRef } from "react";

/** Squares are [column, row] on a 5x5 board, [0, 0] = top left. */
type Square = [number, number];

export interface Piece {
  glyph: string;
  side: "light" | "dark";
  path: Square[];
  becomes?: string; // promotion: glyph after the last move
  captured?: boolean; // fades out near the end
}

export type SceneName =
  | "knight" | "rook" | "promotion" | "race" | "royal"
  | "tour" | "bishop" | "faceoff" | "queen" | "mate";

const light = (glyph: string, ...path: Square[]): Piece => ({ glyph, side: "light", path });
const dark = (glyph: string, ...path: Square[]): Piece => ({ glyph, side: "dark", path });

const SCENES: Record<SceneName, Piece[]> = {
  knight: [light("♞", [0, 4], [1, 2], [2, 4], [3, 2], [2, 0])],
  rook: [
    light("♜", [0, 4], [0, 2], [4, 2]),
    { ...dark("♟", [2, 2]), captured: true },
    { ...dark("♟", [4, 2]), captured: true },
  ],
  promotion: [{ ...light("♟", [2, 4], [2, 2], [2, 1], [2, 0]), becomes: "♛" }],
  race: [
    light("♝", [0, 4], [4, 0]),
    light("♜", [2, 4], [2, 2], [2, 1]),
    dark("♞", [4, 4], [3, 2], [4, 1]),
  ],
  royal: [light("♚", [1, 4], [1, 3], [1, 1]), light("♛", [3, 4], [3, 2], [3, 0])],
  tour: [light("♞", [0, 0], [2, 1], [4, 0], [3, 2], [4, 4], [2, 3], [0, 4], [1, 2])],
  bishop: [light("♝", [0, 4], [2, 2], [0, 0], [1, 1], [4, 4])],
  faceoff: [light("♟", [2, 4], [2, 3], [2, 2]), dark("♟", [2, 0], [2, 1])],
  queen: [light("♛", [0, 4], [0, 0], [4, 4], [4, 0], [2, 2])],
  mate: [
    light("♛", [0, 3], [3, 0]),
    light("♜", [0, 1], [4, 1]),
    { ...dark("♚", [4, 0]), captured: true },
  ],
};

const at = ([x, y]: Square) => `translate(${x * 100}%, ${y * 100}%)`;

export default function ChessScene({ name, duration, paused }: { name: SceneName; duration: number; paused: boolean }) {
  const board = useRef<HTMLDivElement>(null);
  const pieces = SCENES[name];

  useEffect(() => {
    const animations: Animation[] = [];
    board.current?.querySelectorAll<HTMLElement>("[data-piece]").forEach((el, n) => {
      const { path, captured, becomes } = pieces[n];
      const timing = { duration: duration * 0.85, fill: "both" as const, easing: "ease-in-out" };
      if (path.length > 1) animations.push(el.animate(path.map((s) => ({ transform: at(s) })), timing));
      if (captured) {
        animations.push(el.animate([{ opacity: 1, offset: 0 }, { opacity: 1, offset: 0.65 }, { opacity: 0, offset: 1 }], timing));
      }
      if (becomes) {
        const [before, after] = el.querySelectorAll("b");
        const swap = (from: number, to: number) => [
          { opacity: from, offset: 0 }, { opacity: from, offset: 0.85 }, { opacity: to, offset: 1 },
        ];
        animations.push(before.animate(swap(1, 0), timing), after.animate(swap(0, 1), timing));
      }
    });
    return () => animations.forEach((a) => a.cancel());
  }, [pieces, duration]);

  // Hold-to-pause also freezes the pieces.
  useEffect(() => {
    board.current?.getAnimations({ subtree: true }).forEach((a) => {
      if (paused) a.pause();
      else if (a.playState === "paused") a.play();
    });
  }, [paused]);

  return (
    <div ref={board} className="scene" aria-hidden="true">
      {Array.from({ length: 25 }, (_, i) => (
        <i key={i} />
      ))}
      {pieces.map((p, n) => (
        <span key={n} data-piece className={`piece ${p.side}`} style={{ transform: at(p.path[0]) }}>
          <b>{p.glyph}</b>
          {p.becomes && <b className="next">{p.becomes}</b>}
        </span>
      ))}
    </div>
  );
}
