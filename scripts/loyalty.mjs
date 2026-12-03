// Repertoire loyalty for a list of players, for choosing the classification cut-offs.
// Usage (Node 22.18+): node scripts/loyalty.mjs user1 user2 user3
// Uses UTC month archives for Jan-Nov 2026, close enough for calibration.
import { analyseRepertoire, openingName } from "../src/lib/openings.ts";

const headers = { "User-Agent": "Chess-Wrapped/0.1 (github.com/theRealNexa/Chess-Wrapped)" };
console.log("username,recognised_games,distinct,core_size,loyalty");

for (const user of process.argv.slice(2).map((u) => u.toLowerCase())) {
  const counts = new Map();
  let failed = false;
  for (let month = 1; month <= 11; month++) {
    const url = `https://api.chess.com/pub/player/${user}/games/2026/${String(month).padStart(2, "0")}`;
    const res = await fetch(url, { headers });
    if (!res.ok) {
      console.error(`${user}: HTTP ${res.status} for month ${month}, skipped`);
      failed = true;
      break;
    }
    for (const game of (await res.json()).games) {
      if (game.rules !== "chess" || !["bullet", "blitz", "rapid", "daily"].includes(game.time_class)) continue;
      const name = openingName(game.pgn, game.eco);
      if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
    }
  }
  const r = !failed && analyseRepertoire(counts);
  if (r) console.log([user, r.recognisedGames, r.distinct, r.coreSize, r.loyalty].join(","));
}
