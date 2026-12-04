// Opening repertoire. Only a JSON import, so scripts/loyalty.mjs can use it directly.
import data from "./opening-data.json" with { type: "json" };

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

// Guards on the 30% rule, which on its own treats an evenly spread repertoire as all core. Untested values.
const MIN_CORE_SHARE = 10; // % of recognised games an opening needs to join the core
export const MIN_GAMES_FOR_LABEL = 20;

export interface Repertoire {
  classification: RepertoireClass | null; // null = too few games to label
  meaning: string;
  loyalty: number; // % of recognised-opening games played with the core
  recognisedGames: number;
  distinct: number;
  coreSize: number;
  ranked: Opening[]; // most played first; the first `coreSize` are the core
}

/** Lower case, no accents or apostrophes, single spaces: "Réti-Opening" -> "reti opening" */
const normalise = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .replace(/defence/g, "defense")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

// Names that belong to a family listed under another name
const ALIASES: Record<string, string> = {
  "Giuoco Piano": "Italian Game",
  "Giuoco Pianissimo": "Italian Game",
  "Closed Sicilian Defense": "Sicilian Defense",
  "Kings Pawn Opening": "King's Pawn Game",
  "Queens Pawn Opening": "Queen's Pawn Game",
  "Indian Game": "Indian Defense",
  "Birds Opening": "Bird Opening",
  "Nimzowitsch Larsen Attack": "Nimzo-Larsen Attack",
  "King's Pawn Opening": "King's Pawn Game",
};

// Longest first, so "Queen's Gambit Declined" wins over "Queen's Gambit"
const LOOKUP: [string, string][] = [
  ...data.families.map((family): [string, string] => [normalise(family), family]),
  ...Object.entries(ALIASES).map(([alias, family]): [string, string] => [normalise(alias), family]),
]
  .map(([key, family]): [string, string] => [key, ALIASES[family] ?? family])
  .sort((a, b) => b[0].length - a[0].length);

const ECO_FAMILY: Record<string, string> = data.eco;

/** Family whose name starts the Chess.com opening URL, e.g. ".../Ruy-Lopez-Berlin-Defense" */
function familyFromUrl(url?: string): string | null {
  const slug = url?.split("/openings/")[1];
  if (!slug) return null;
  if (slug.includes("London-System")) return "London System";
  const name = `${normalise(slug)} `;
  return LOOKUP.find(([key]) => name.startsWith(`${key} `))?.[1] ?? null;
}

/**
 * Opening family for a game, or null if it can't be identified reliably.
 * The URL name is tried first: many ECO codes cover several families, so the code
 * is only a backup, and only when it points to a single family.
 */
export function openingName(pgn?: string, ecoUrl?: string): string | null {
  const fromUrl = familyFromUrl(pgn?.match(/\[ECOUrl "([^"]+)"\]/)?.[1] ?? ecoUrl);
  if (fromUrl) return fromUrl;
  const code = pgn?.match(/\[ECO "([A-E]\d\d)"\]/)?.[1];
  return (code && ECO_FAMILY[code]) || null;
}

const sum = (list: Opening[]) => list.reduce((total, o) => total + o.games, 0);

/**
 * Starting from the most-played opening, keep adding the next one while it has
 * no more than 30% fewer games than the one directly above it, and at least
 * MIN_CORE_SHARE % of all games. The core can be empty.
 */
export function coreSize(ranked: Opening[]): number {
  const total = sum(ranked);
  let size = 0;
  while (size < ranked.length) {
    const { games } = ranked[size];
    if (games * 100 < total * MIN_CORE_SHARE) break;
    // Integer form of: next >= 70% of previous
    if (size > 0 && games * 10 < ranked[size - 1].games * 7) break;
    size++;
  }
  return size;
}

/** `counts` maps opening name to games played. Null if no opening was recognised. */
export function analyseRepertoire(counts: Map<string, number>): Repertoire | null {
  const ranked = [...counts]
    .map(([name, games]) => ({ name, games }))
    .sort((a, b) => b.games - a.games || a.name.localeCompare(b.name));
  if (!ranked.length) return null;

  const size = coreSize(ranked);
  const recognisedGames = sum(ranked);
  const exact = (sum(ranked.slice(0, size)) / recognisedGames) * 100;
  const match = CLASSES.find((c) => exact >= c.min)!;
  const enough = recognisedGames >= MIN_GAMES_FOR_LABEL;

  return {
    classification: enough ? match.label : null,
    meaning: enough ? match.meaning : `A label needs at least ${MIN_GAMES_FOR_LABEL} recognised-opening games.`,
    loyalty: Math.round(exact * 10) / 10,
    recognisedGames,
    distinct: ranked.length,
    coreSize: size,
    ranked,
  };
}
