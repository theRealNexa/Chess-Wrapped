// Rebuilds src/lib/opening-data.json from https://github.com/lichess-org/chess-openings (CC0).
// Usage: node scripts/build-opening-data.mjs <path to a clone of that repo>
import { readFileSync, writeFileSync } from "node:fs";

const dir = process.argv[2];
if (!dir) throw new Error("Pass the path to a clone of lichess-org/chess-openings");

const families = new Set();
const byEco = new Map();
for (const volume of "abcde") {
  for (const line of readFileSync(`${dir}/${volume}.tsv`, "utf8").trim().split("\n").slice(1)) {
    const [eco, name] = line.split("\t");
    // "Sicilian Defense: Najdorf Variation" -> "Sicilian Defense"
    const family = name.split(/[:,]/)[0];
    if (family === "Formation" || family === "Queen's Pawn") continue; // not family names
    families.add(family);
    if (!byEco.has(eco)) byEco.set(eco, new Set());
    byEco.get(eco).add(family);
  }
}

// Only codes that point to exactly one family can identify it
const eco = Object.fromEntries([...byEco].filter(([, s]) => s.size === 1).map(([code, s]) => [code, [...s][0]]).sort());
writeFileSync(
  new URL("../src/lib/opening-data.json", import.meta.url),
  JSON.stringify({ families: [...families].sort(), eco }, null, 1) + "\n"
);
console.log(`${families.size} families, ${Object.keys(eco).length} unambiguous ECO codes`);
