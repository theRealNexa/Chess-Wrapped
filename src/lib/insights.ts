// Recap insights worked out from the period's games.

export type Outcome = "win" | "loss" | "draw";

export interface GameRecord {
  endTime: number;
  date: string; // YYYY-MM-DD in the viewer's time zone
  month: number; // 1..12
  hour: number; // 0..23
  outcome: Outcome;
  result: string; // Chess.com's code for how it ended, from the loser's side or the draw
  mode: string;
  isWhite: boolean;
  live: boolean; // false = daily chess
  timeControl: string; // raw, e.g. "180+2"
  opponent: string;
  myRating: number;
  oppRating: number;
  opening: string | null;
  pgn: string;
}

export interface Record3 {
  games: number;
  wins: number;
  draws: number;
  losses: number;
  winRate: number;
}

export interface Insights {
  dailyStreak: { days: number; from: string; to: string } | null;
  winStreak: { games: number; from: string; to: string } | null;
  peakHour: { hour: number; games: number } | null;
  playtime: { seconds: number; games: number; estimated: number };
  bestFriend: ({ name: string } & Record3) | null;
  favouriteOpening: ({ name: string } & Record3) | null;
  evolution: { label: string; opening: string; share: number }[];
  edge: { higher: Record3; similar: Record3; lower: Record3 };
  style: Style | null;
  opponents: number;
  opponentSample: string[]; // for the countries lookup
  roast: Roast;
}

export interface Style {
  games: number;
  forcing: number; // % of your moves that are checks or fresh captures
  opponentForcing: number;
  firstStrike: number; // % of games where you made the first capture or check
  tone: "Aggressive" | "Passive";
  initiative: "Proactive" | "Reactive";
}

export interface RatedGame {
  opponent: string;
  rating: number; // opponent's rating after that game
  mode: string;
  date: string;
}

/** Raw numbers kept for the roast-style personality slides. */
export interface Roast {
  bestScalp: RatedGame | null; // highest rated opponent you beat
  worstLoss: RatedGame | null; // lowest rated opponent you lost to
  resigned: number; // you resigned
  checkmated: number; // you were checkmated
  flagged: number; // you lost on time
  abandoned: number; // you left the game
  checkmatesGiven: number;
  stalemates: number;
  losingStreak: number;
  fastestMate: number | null; // fewest moves before you were checkmated
  neverCastled: number; // of `longGames`
  longGames: number; // games of 15+ moves
}

type RoastGame = Pick<GameRecord, "outcome" | "result" | "opponent" | "oppRating" | "mode" | "date" | "isWhite" | "pgn">;

/** `games` must be oldest first. */
export function buildRoast(games: RoastGame[]): Roast {
  const lostBy = (result: string) => games.filter((g) => g.outcome === "loss" && g.result === result).length;
  const pick = (outcome: Outcome, better: (a: number, b: number) => boolean): RatedGame | null => {
    let found: RoastGame | null = null;
    for (const g of games) if (g.outcome === outcome && (!found || better(g.oppRating, found.oppRating))) found = g;
    return found && { opponent: found.opponent, rating: found.oppRating, mode: found.mode, date: found.date };
  };

  let losingStreak = 0;
  let run = 0;
  let fastestMate: number | null = null;
  let longGames = 0;
  let neverCastled = 0;
  for (const g of games) {
    run = g.outcome === "loss" ? run + 1 : 0;
    losingStreak = Math.max(losingStreak, run);

    const moves = sanMoves(g.pgn);
    const fullMoves = Math.ceil(moves.length / 2);
    if (g.outcome === "loss" && g.result === "checkmated" && fullMoves > 0) {
      fastestMate = Math.min(fastestMate ?? fullMoves, fullMoves);
    }
    if (fullMoves >= 15) {
      longGames++;
      const mine = moves.filter((_, i) => (i % 2 === 0) === g.isWhite);
      if (!mine.some((m) => m.startsWith("O-O"))) neverCastled++;
    }
  }

  return {
    bestScalp: pick("win", (a, b) => a > b),
    worstLoss: pick("loss", (a, b) => a < b),
    resigned: lostBy("resigned"),
    checkmated: lostBy("checkmated"),
    flagged: lostBy("timeout"),
    abandoned: lostBy("abandoned"),
    checkmatesGiven: games.filter((g) => g.outcome === "win" && g.result === "checkmated").length,
    stalemates: games.filter((g) => g.result === "stalemate").length,
    losingStreak,
    fastestMate,
    neverCastled,
    longGames,
  };
}

/** Ratings in the archive are post-game, so small gaps are treated as equal. */
export const RATING_GAP = 25;
export const OPPONENT_SAMPLE = 100;
const QUARTERS = [
  { label: "Jan–Mar", months: [1, 2, 3] },
  { label: "Apr–Jun", months: [4, 5, 6] },
  { label: "Jul–Sep", months: [7, 8, 9] },
  { label: "Oct–Nov", months: [10, 11] },
];

const pct = (n: number, total: number) => (total ? Math.round((n / total) * 1000) / 10 : 0);

function tally(games: GameRecord[]): Record3 {
  const count = (o: Outcome) => games.filter((g) => g.outcome === o).length;
  const wins = count("win");
  return { games: games.length, wins, draws: count("draw"), losses: count("loss"), winRate: pct(wins, games.length) };
}

function groupBy<T>(items: T[], key: (item: T) => string | null) {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const k = key(item);
    if (k === null) continue;
    const group = groups.get(k);
    if (group) group.push(item);
    else groups.set(k, [item]);
  }
  return groups;
}

/** Biggest group; ties go to the name that sorts first. */
function biggest<T>(groups: Map<string, T[]>): [string, T[]] | null {
  return [...groups].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))[0] ?? null;
}

const dayNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / 86_400_000;

export function longestDailyStreak(dates: string[]): Insights["dailyStreak"] {
  const days = [...new Set(dates)].sort();
  let best: Insights["dailyStreak"] = null;
  let start = 0;
  days.forEach((day, i) => {
    if (i && dayNumber(day) - dayNumber(days[i - 1]) !== 1) start = i;
    if (!best || i - start + 1 > best.days) best = { days: i - start + 1, from: days[start], to: day };
  });
  return best;
}

/** `games` must be oldest first. Draws and losses both end a streak. */
export function longestWinStreak(games: Pick<GameRecord, "outcome" | "date">[]): Insights["winStreak"] {
  let best: Insights["winStreak"] = null;
  let start = 0;
  games.forEach((g, i) => {
    if (g.outcome !== "win") {
      start = i + 1;
      return;
    }
    if (!best || i - start + 1 > best.games) best = { games: i - start + 1, from: games[start].date, to: g.date };
  });
  return best;
}

function pgnTime(pgn: string, dateTag: string, timeTag: string): number | null {
  const date = pgn.match(new RegExp(`\\[${dateTag} "(\\d{4})\\.(\\d\\d)\\.(\\d\\d)"\\]`));
  const time = pgn.match(new RegExp(`\\[${timeTag} "(\\d\\d:\\d\\d:\\d\\d)"\\]`));
  return date && time ? Date.parse(`${date[1]}-${date[2]}-${date[3]}T${time[1]}Z`) / 1000 : null;
}

/**
 * Seconds spent on a live game: the PGN start and end times when they look sane,
 * otherwise an estimate from the time control (both clocks, 40 moves each).
 */
export function gameSeconds(pgn: string, timeControl: string): { seconds: number; estimated: boolean } | null {
  const [base, inc = 0] = timeControl.split("+").map(Number);
  const start = pgnTime(pgn, "UTCDate", "UTCTime");
  const end = pgnTime(pgn, "EndDate", "EndTime");
  if (start !== null && end !== null && end >= start && end - start <= 6 * 3600) {
    return { seconds: end - start, estimated: false };
  }
  if (!(base > 0) || !Number.isFinite(inc)) return null;
  // Assume each side uses about 60% of the time available.
  return { seconds: Math.round(2 * (base + 40 * inc) * 0.6), estimated: true };
}

const SAN = /^(O-O(-O)?|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](=[QRBN])?)[+#]?$/;

/** The moves actually played, in order, as plain SAN. */
export function sanMoves(pgn: string): string[] {
  let text = pgn
    .replace(/^\s*\[.*\]\s*$/gm, " ") // headers
    .replace(/\{[^}]*\}|;[^\n]*/g, " "); // comments, including clocks
  // Variations can be nested, so remove the innermost until none are left
  for (let before = ""; before !== text; ) {
    before = text;
    text = text.replace(/\([^()]*\)/g, " ");
  }
  return text
    .replace(/\$\d+/g, " ") // numeric annotation glyphs
    .replace(/\d+\.+/g, " ") // move numbers, attached or not
    .split(/\s+/)
    .map((token) => token.replace(/[!?]+$/, "").replace(/^0-0-0/, "O-O-O").replace(/^0-0/, "O-O"))
    .filter((token) => SAN.test(token));
}

/**
 * Move-based tendencies, compared with the same player's opponents (no engine, no fixed cut-offs).
 * Recaptures are not counted as forcing: they answer the opponent.
 */
export function playingStyle(games: Pick<GameRecord, "pgn" | "isWhite">[]): Style | null {
  const moves = [0, 0]; // [you, opponent]
  const forcing = [0, 0];
  let counted = 0;
  let contested = 0;
  let struckFirst = 0;

  for (const g of games) {
    const list = sanMoves(g.pgn);
    if (list.length < 10) continue; // too short to say anything
    counted++;
    let lastCapture = "";
    let first: number | null = null;
    list.forEach((san, i) => {
      const who = (i % 2 === 0) === g.isWhite ? 0 : 1;
      const capture = san.includes("x");
      const square = san.match(/[a-h][1-8](?!.*[a-h][1-8])/)?.[0] ?? "";
      const isForcing = /[+#]/.test(san) || (capture && square !== lastCapture);
      moves[who]++;
      if (isForcing) {
        forcing[who]++;
        first ??= who;
      }
      lastCapture = capture ? square : "";
    });
    if (first !== null) {
      contested++;
      if (first === 0) struckFirst++;
    }
  }
  if (!counted) return null;

  const mine = pct(forcing[0], moves[0]);
  const theirs = pct(forcing[1], moves[1]);
  const firstStrike = pct(struckFirst, contested);
  return {
    games: counted,
    forcing: mine,
    opponentForcing: theirs,
    firstStrike,
    tone: mine > theirs ? "Aggressive" : "Passive",
    initiative: firstStrike > 50 ? "Proactive" : "Reactive",
  };
}

/** Up to `size` items spread evenly across the list, so the sample isn't just one period. */
export function spread<T>(items: T[], size: number): T[] {
  if (items.length <= size) return items;
  return Array.from({ length: size }, (_, i) => items[Math.floor((i * items.length) / size)]);
}

export function buildInsights(records: GameRecord[]): Insights {
  const games = [...records].sort((a, b) => a.endTime - b.endTime);
  const peak = biggest(groupBy(games, (g) => String(g.hour)));

  const playtime = { seconds: 0, games: 0, estimated: 0 };
  for (const g of games) {
    const time = g.live ? gameSeconds(g.pgn, g.timeControl) : null;
    if (!time) continue;
    playtime.seconds += time.seconds;
    playtime.games++;
    if (time.estimated) playtime.estimated++;
  }

  const byOpponent = groupBy(games, (g) => g.opponent.toLowerCase());
  const friend = biggest(byOpponent);
  const opening = biggest(groupBy(games, (g) => g.opening));

  const evolution = QUARTERS.flatMap(({ label, months }) => {
    const known = games.filter((g) => g.opening && months.includes(g.month));
    const top = biggest(groupBy(known, (g) => g.opening));
    return top ? [{ label, opening: top[0], share: pct(top[1].length, known.length) }] : [];
  });

  const gap = (g: GameRecord) => g.oppRating - g.myRating;

  return {
    dailyStreak: longestDailyStreak(games.map((g) => g.date)),
    winStreak: longestWinStreak(games),
    peakHour: peak ? { hour: Number(peak[0]), games: peak[1].length } : null,
    playtime,
    bestFriend: friend && friend[1].length > 1 ? { name: friend[1][0].opponent, ...tally(friend[1]) } : null,
    favouriteOpening: opening ? { name: opening[0], ...tally(opening[1]) } : null,
    evolution,
    edge: {
      higher: tally(games.filter((g) => gap(g) > RATING_GAP)),
      similar: tally(games.filter((g) => Math.abs(gap(g)) <= RATING_GAP)),
      lower: tally(games.filter((g) => gap(g) < -RATING_GAP)),
    },
    style: playingStyle(games),
    opponents: byOpponent.size,
    opponentSample: spread([...byOpponent.keys()], OPPONENT_SAMPLE),
    roast: buildRoast(games),
  };
}
