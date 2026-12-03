// Opening repertoire. No imports, so scripts/loyalty.mjs can use it directly.

export interface Opening {
  name: string;
  games: number;
}

export type RepertoireClass = "The Loyalist" | "The Specialist" | "The Balanced Player" | "The Adventurer" | "The Explorer";

// PROVISIONAL cut-offs (minimum loyalty %). Not yet tested against real players:
// run scripts/loyalty.mjs on a sample and adjust.
const CLASSES: { min: number; label: RepertoireClass; meaning: string }[] = [
  { min: 75, label: "The Loyalist", meaning: "You rely very heavily on your core repertoire." },
  { min: 60, label: "The Specialist", meaning: "You have a clear, established set of preferred openings." },
  { min: 40, label: "The Balanced Player", meaning: "You mix familiar openings with plenty of experimentation." },
  { min: 25, label: "The Adventurer", meaning: "You often venture beyond your core repertoire." },
  { min: 0, label: "The Explorer", meaning: "You play a broad range without a strongly concentrated core." },
];

export interface Repertoire {
  classification: RepertoireClass;
  meaning: string;
  loyalty: number; // % of recognised-opening games played with the core
  recognisedGames: number;
  distinct: number;
  coreSize: number;
  ranked: Opening[]; // most played first; the first `coreSize` are the core
}

// The family name ends at the first of these words: "Sicilian Defense Open Dragon" -> "Sicilian Defense"
const FAMILY_END = new Set(["Defense", "Game", "Opening", "Gambit", "Attack", "System"]);

// URL slugs lose punctuation
const pretty = (name: string) => name.replace(/^(King|Queen|Bishop)s /, "$1's ").replace("Caro Kann", "Caro-Kann");

/**
 * Opening family from a game's PGN headers, or null if it can't be identified.
 * Chess.com's ECOUrl is very specific (down to single moves), so variations are merged.
 */
export function openingName(pgn?: string, ecoUrl?: string): string | null {
  const url = pgn?.match(/\[ECOUrl "([^"]+)"\]/)?.[1] ?? ecoUrl;
  const slug = url?.split("/openings/")[1];
  if (slug) {
    // Drop trailing moves such as "...3.Bc4" or "-2...Nc6"
    const words = slug.split(/\.\.\.|-(?=\d)/)[0].split("-").filter(Boolean);
    if (words.length && !/^(Undefined|Unknown)$/i.test(words[0])) {
      if (slug.includes("London-System")) return "London System";
      const end = words.findIndex((w) => FAMILY_END.has(w));
      if (end === -1) return pretty(words.join(" "));
      const keep = /^(Accepted|Declined)$/.test(words[end + 1] ?? "") ? end + 2 : end + 1;
      return pretty(words.slice(0, keep).join(" "));
    }
  }
  const eco = pgn?.match(/\[ECO "([A-E]\d\d)"\]/)?.[1];
  return eco ? `ECO ${eco}` : null;
}

/**
 * Starting from the most-played opening, keep adding the next one while it has
 * no more than 30% fewer games than the one directly above it.
 */
export function coreSize(ranked: Opening[]): number {
  let size = Math.min(ranked.length, 1);
  // Integer form of: next >= 70% of previous
  while (size < ranked.length && ranked[size].games * 10 >= ranked[size - 1].games * 7) size++;
  return size;
}

/** `counts` maps opening name to games played. Null if no opening was recognised. */
export function analyseRepertoire(counts: Map<string, number>): Repertoire | null {
  const ranked = [...counts]
    .map(([name, games]) => ({ name, games }))
    .sort((a, b) => b.games - a.games || a.name.localeCompare(b.name));
  if (!ranked.length) return null;

  const size = coreSize(ranked);
  const sum = (list: Opening[]) => list.reduce((total, o) => total + o.games, 0);
  const recognisedGames = sum(ranked);
  const exact = (sum(ranked.slice(0, size)) / recognisedGames) * 100;
  const { label, meaning } = CLASSES.find((c) => exact >= c.min)!;

  return {
    classification: label,
    meaning,
    loyalty: Math.round(exact * 10) / 10,
    recognisedGames,
    distinct: ranked.length,
    coreSize: size,
    ranked,
  };
}
