// Small builders for Chess.com archive games, so tests state only what matters to them.
import type { ChessComGame } from "../chesscom";

let counter = 0;

interface Options {
  /** Epoch seconds when the game ended */
  end: number;
  me?: string;
  /** Result code for `me`: "win", "resigned", "checkmated", "timeout", "agreed"... */
  result?: string;
  opponent?: string;
  /** Opponent's result code; defaults to a sensible counterpart */
  oppResult?: string;
  asWhite?: boolean;
  myRating?: number;
  oppRating?: number;
  timeClass?: string;
  rules?: string;
  timeControl?: string;
  url?: string;
  pgn?: string;
  eco?: string;
}

export function game(o: Options): ChessComGame {
  const me = o.me ?? "tester";
  const result = o.result ?? "win";
  const oppResult = o.oppResult ?? (result === "win" ? "resigned" : "win");
  const mine = { username: me, result, rating: o.myRating ?? 1500 };
  const theirs = { username: o.opponent ?? "rival", result: oppResult, rating: o.oppRating ?? 1500 };
  const asWhite = o.asWhite ?? true;
  return {
    url: o.url ?? `https://www.chess.com/game/live/${++counter}`,
    end_time: o.end,
    rules: o.rules ?? "chess",
    time_class: o.timeClass ?? "blitz",
    time_control: o.timeControl ?? "300",
    white: asWhite ? mine : theirs,
    black: asWhite ? theirs : mine,
    pgn: o.pgn,
    eco: o.eco,
  };
}

/** Epoch seconds for a UTC date and time */
export const utc = (y: number, m: number, d: number, h = 0, min = 0) => Date.UTC(y, m - 1, d, h, min) / 1000;