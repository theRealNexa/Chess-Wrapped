import { describe, expect, it } from "vitest";
import { analyseRepertoire, coreSize, MIN_GAMES_FOR_LABEL, openingName } from "./openings";

const ranked = (...games: number[]) => games.map((g, i) => ({ name: `Opening ${i}`, games: g }));

describe("openingName", () => {
  it("takes the family from the start of the opening URL", () => {
    expect(openingName(undefined, "https://www.chess.com/openings/Sicilian-Defense-Najdorf-Variation")).toBe("Sicilian Defense");
    expect(openingName(undefined, "https://www.chess.com/openings/Ruy-Lopez-Berlin-Defense")).toBe("Ruy Lopez");
  });

  it("prefers the longer family, so a declined gambit is not folded into the plain one", () => {
    expect(openingName(undefined, "https://www.chess.com/openings/Queens-Gambit-Declined-Tarrasch-Defense")).toBe(
      "Queen's Gambit Declined"
    );
  });

  it("handles the London System wherever its name sits in the URL", () => {
    expect(openingName(undefined, "https://www.chess.com/openings/Queens-Pawn-Opening-Accelerated-London-System")).toBe(
      "London System"
    );
  });

  it("reads the URL from the PGN header before the eco field", () => {
    const pgn = '[ECOUrl "https://www.chess.com/openings/Italian-Game-Giuoco-Piano"]';
    expect(openingName(pgn, "https://www.chess.com/openings/Ruy-Lopez")).toBe("Italian Game");
  });

  it("falls back to the ECO code when the URL names no known family", () => {
    expect(openingName('[ECO "A02"]', undefined)).toBe("Bird Opening");
  });

  it("returns null when nothing identifies the opening", () => {
    expect(openingName(undefined, undefined)).toBeNull();
    expect(openingName("[Event \"Live Chess\"]", "https://www.chess.com/openings/Totally-Made-Up")).toBeNull();
  });
});

describe("coreSize", () => {
  it("keeps adding openings while each has at least 70% of the one above", () => {
    expect(coreSize(ranked(50, 40, 10))).toBe(2); // 40 >= 35, then 10 < 28
  });

  it("stops at an opening with under 10% of games", () => {
    expect(coreSize(ranked(92, 8))).toBe(1);
  });

  it("can be empty when nothing reaches 10%", () => {
    expect(coreSize(Array.from({ length: 20 }, () => ({ name: "x", games: 5 })))).toBe(0);
  });

  it("is zero for an empty list", () => {
    expect(coreSize([])).toBe(0);
  });
});

describe("analyseRepertoire", () => {
  it("returns null when no opening was recognised", () => {
    expect(analyseRepertoire(new Map())).toBeNull();
  });

  it("ranks by games, then name, and works out loyalty from the core", () => {
    const result = analyseRepertoire(
      new Map([
        ["B", 40],
        ["A", 50],
        ["C", 10],
      ])
    )!;
    expect(result.ranked.map((o) => o.name)).toEqual(["A", "B", "C"]);
    expect(result.coreSize).toBe(2);
    expect(result.loyalty).toBe(90);
    expect(result.classification).toBe("The Loyalist");
    expect(result.recognisedGames).toBe(100);
    expect(result.distinct).toBe(3);
  });

  it("breaks ties by name", () => {
    const result = analyseRepertoire(new Map([["Zeta", 5], ["Alpha", 5]]))!;
    expect(result.ranked.map((o) => o.name)).toEqual(["Alpha", "Zeta"]);
  });

  it("gives no label below the minimum number of games", () => {
    const result = analyseRepertoire(new Map([["A", MIN_GAMES_FOR_LABEL - 1]]))!;
    expect(result.classification).toBeNull();
    expect(result.meaning).toContain(String(MIN_GAMES_FOR_LABEL));
  });

  it("labels an evenly spread repertoire as The Explorer", () => {
    const counts = new Map(Array.from({ length: 20 }, (_, i) => [`Opening ${i}`, 5] as [string, number]));
    const result = analyseRepertoire(counts)!;
    expect(result.coreSize).toBe(0);
    expect(result.loyalty).toBe(0);
    expect(result.classification).toBe("The Explorer");
  });

  it("uses the cut-offs 75 / 60 / 40 / 25", () => {
    // One opening with `core` games and the rest spread thinly, 100 games in all.
    const label = (core: number) => {
      const counts = new Map<string, number>([["Core", core]]);
      for (let i = 0; i < 100 - core; i++) counts.set(`Other ${i}`, 1);
      return analyseRepertoire(counts)!.classification;
    };
    expect(label(75)).toBe("The Loyalist");
    expect(label(74)).toBe("The Specialist");
    expect(label(60)).toBe("The Specialist");
    expect(label(59)).toBe("The Balanced Player");
    expect(label(40)).toBe("The Balanced Player");
    expect(label(39)).toBe("The Adventurer");
    expect(label(25)).toBe("The Adventurer");
    expect(label(24)).toBe("The Explorer");
  });
});