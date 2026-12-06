/** A PGN like Chess.com's: header tags, then a move list that nothing reads. */
export function pgn(o: { start?: string; end?: string; date?: string; ecoUrl?: string; eco?: string; moves?: number } = {}) {
  const date = o.date ?? "2026.03.14";
  const tags = [
    `[Event "Live Chess"]`,
    `[Site "Chess.com"]`,
    `[Date "${date}"]`,
    `[Round "-"]`,
    `[White "tester"]`,
    `[Black "rival"]`,
    `[Result "1-0"]`,
    `[WhiteElo "1500"]`,
    `[BlackElo "1500"]`,
    `[TimeControl "300"]`,
    ...(o.start ? [`[UTCDate "${date}"]`, `[UTCTime "${o.start}"]`] : []),
    ...(o.end ? [`[EndDate "${date}"]`, `[EndTime "${o.end}"]`] : []),
    ...(o.eco ? [`[ECO "${o.eco}"]`] : []),
    ...(o.ecoUrl ? [`[ECOUrl "${o.ecoUrl}"]`] : []),
    `[Termination "tester won by resignation"]`,
  ];
  const moves = Array.from({ length: o.moves ?? 40 }, (_, i) => `${i + 1}. e4 {[%clk 0:04:${String(59 - (i % 60)).padStart(2, "0")}.3]} e5 {[%clk 0:04:58.1]}`);
  return `${tags.join("\n")}\n\n${moves.join(" ")} 1-0`;
}