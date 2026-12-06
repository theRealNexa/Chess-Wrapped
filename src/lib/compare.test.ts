import { describe, expect, it } from "vitest";
import { game, utc } from "./__fixtures__/games";
import { compareRows } from "./compare";
import { summarize } from "./stats";

const player = (name: string, games: Parameters<typeof summarize>[1], stats = {}) => summarize(name, games, stats, "UTC");
const day = (d: number) => utc(2026, 4, d, 12);
const row = (rows: ReturnType<typeof compareRows>, label: string) => rows.find((r) => r.label === label)!;

describe("compareRows", () => {
  const a = player("alice", [
    game({ me: "alice", end: day(1) }),
    game({ me: "alice", end: day(2) }),
    game({ me: "alice", end: day(3), result: "resigned" }),
  ]);
  const b = player("bob", [game({ me: "bob", end: day(1) }), game({ me: "bob", end: day(5), result: "resigned" })]);
  const rows = compareRows(a, b);

  it("marks who is ahead on a scored row", () => {
    expect(row(rows, "Games played")).toMatchObject({ values: ["3", "2"], lead: 0 });
    expect(row(rows, "Active days")).toMatchObject({ lead: 0 });
    expect(row(rows, "Game streak")).toMatchObject({ values: ["3", "1"], lead: 0 });
  });

  it("leaves the lead empty when level", () => {
    expect(row(rows, "Openings tried")).toMatchObject({ values: ["0", "0"], lead: null });
  });

  it("shows the second player as ahead when they lead", () => {
    const swapped = compareRows(b, a);
    expect(row(swapped, "Games played")).toMatchObject({ values: ["2", "3"], lead: 1 });
  });

  it("shows win rates as percentages", () => {
    expect(row(rows, "Win rate")).toMatchObject({ values: ["66.7%", "50%"], lead: 0 });
  });

  it("only adds a rating row for a mode when someone has a rating", () => {
    const withRating = compareRows(
      player("alice", [], { chess_blitz: { last: { rating: 1600 } } }),
      player("bob", [], { chess_blitz: { last: { rating: 1500 } } })
    );
    expect(row(withRating, "Blitz rating now")).toMatchObject({ values: ["1600", "1500"], lead: 0 });
    expect(withRating.find((r) => r.label === "Bullet rating now")).toBeUndefined();
  });

  it("shows a dash, with no lead, when one side has no rating", () => {
    const oneSided = compareRows(player("alice", [], { chess_rapid: { last: { rating: 1400 } } }), player("bob", []));
    expect(row(oneSided, "Rapid rating now")).toMatchObject({ values: ["1400", "—"], lead: null });
  });

  it("only scores the giant-killer gap for a win over a higher-rated player", () => {
    const upset = player("alice", [game({ me: "alice", end: day(1), myRating: 1500, oppRating: 1700 })]);
    const none = player("bob", [game({ me: "bob", end: day(1), myRating: 1500, oppRating: 1400 })]);
    expect(row(compareRows(upset, none), "Giant-killer gap")).toMatchObject({ values: ["+200", "—"], lead: null });
  });

  it("shows favourite opening and main mode without scoring them", () => {
    expect(row(rows, "Favourite opening")).toMatchObject({ values: ["—", "—"], lead: null });
    expect(row(rows, "Main mode")).toMatchObject({ values: ["Blitz", "Blitz"], lead: null });
  });
});