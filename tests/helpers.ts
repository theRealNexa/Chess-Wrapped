import type { ChessComGame } from "../src/lib/chesscom";
import type { GameRecord } from "../src/lib/insights";

let id = 0;
const at = (iso: string) => Date.parse(iso) / 1000;

/** A made-up game as the app records it. */
export function record(over: Partial<GameRecord> & { date?: string } = {}): GameRecord {
  const date = over.date ?? "2026-03-01";
  return {
    endTime: at(`${date}T12:00:00Z`) + ++id,
    date,
    month: Number(date.slice(5, 7)),
    hour: 12,
    outcome: "win",
    isWhite: true,
    live: true,
    mode: "blitz",
    url: `https://www.chess.com/game/live/${id}`,
    timeControl: "180",
    opponent: `opp${id}`,
    myRating: 1000,
    oppRating: 1000,
    myResult: "win",
    oppResult: "resigned",
    opening: null,
    pgn: "",
    ...over,
  };
}

/** A made-up game as Chess.com returns it. "me" plays White. */
export function apiGame(endIso: string, over: Partial<ChessComGame> & { result?: string } = {}): ChessComGame {
  const { result = "win", ...rest } = over;
  return {
    url: `https://www.chess.com/game/live/${++id}`,
    end_time: at(endIso),
    rules: "chess",
    time_class: "blitz",
    time_control: "180",
    white: { username: "Me", result, rating: 1000 },
    black: { username: "them", result: result === "win" ? "resigned" : "win", rating: 1000 },
    ...rest,
  };
}
