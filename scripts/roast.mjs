// Prints the roast numbers for one player. Usage (Node 22.18+): node scripts/roast.mjs username
// Uses UTC dates for Jan-Nov 2026, so boundary games can differ slightly from the app.
import { buildRoast } from "../src/lib/insights.ts";

const me = process.argv[2]?.toLowerCase();
if (!me) throw new Error("Usage: node scripts/roast.mjs <username>");
const headers = { "User-Agent": "Chess-Wrapped/0.1 (github.com/theRealNexa/Chess-Wrapped)" };
const DRAWS = new Set(["agreed", "repetition", "stalemate", "insufficient", "timevsinsufficient", "50move"]);
const games = [];
const seen = new Set();

for (let month = 1; month <= 11; month++) {
  const res = await fetch(`https://api.chess.com/pub/player/${me}/games/2026/${String(month).padStart(2, "0")}`, { headers });
  if (!res.ok) throw new Error(`Month ${month}: HTTP ${res.status}`);
  for (const g of (await res.json()).games) {
    if (seen.has(g.url) || g.rules !== "chess" || !["bullet", "blitz", "rapid", "daily"].includes(g.time_class)) continue;
    seen.add(g.url);
    const isWhite = g.white.username.toLowerCase() === me;
    const [side, rival] = isWhite ? [g.white, g.black] : [g.black, g.white];
    const outcome = side.result === "win" ? "win" : DRAWS.has(side.result) ? "draw" : "loss";
    games.push({
      endTime: g.end_time, outcome, isWhite, pgn: g.pgn ?? "", mode: g.time_class,
      result: outcome === "win" ? rival.result : side.result,
      opponent: rival.username, oppRating: rival.rating,
      date: new Date(g.end_time * 1000).toISOString().slice(0, 10),
    });
  }
}
console.log(`${games.length} games`);
console.log(buildRoast(games.sort((a, b) => a.endTime - b.endTime)));
