# ChessWrapped

Your chess year, wrapped: a story-style recap built from the public Chess.com API.

**Reporting period:** January 1 – November 30, 2026 · **Modes:** Bullet, Blitz, Rapid, Daily · standard chess only (no variants)

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000, enter a Chess.com username. Tap right/left to move between stories, hold to pause. Each slide opens with a short chess move, and the last one is a share card (3 styles, 3 colour sets, save or share). The phone share sheet needs HTTPS; elsewhere Share saves the image.

## Status

**Section 1 — Your Chess Year at a Glance**

- Total games, wins / draws / losses, win / draw / loss rates
- Mode breakdown and most-played mode
- Current and best rating per mode

**Section 2 — Your Playing Habits**

- Busiest month, active days, average games per active day, busiest single day
- Time of day (night / morning / afternoon / evening) and most active weekday
- White vs Black games and win rates
- Most-played time control (top 3)

### Data sources

| Endpoint | Used for |
| --- | --- |
| `/pub/player/{username}/stats` | Current and best ratings (all-time, **not** limited to the period) |
| `/pub/player/{username}/games/{year}/{month}` | Everything else, filtered to Jan–Nov 2026 |

### Notes

- Games are filtered by `end_time` and de-duplicated by game URL.
- Archives are fetched serially, from December 2025 to December 2026, so boundary games aren't missed in any time zone.
- A request that hits a rate limit, server error or network failure is tried 3 times. If it still fails, an error is shown rather than partial totals.
- The computed summary (not the raw archives) is cached for 12 hours per username and time zone.
- **Time zone:** days, months and times of day are read in the visitor's browser time zone (passed as `?tz=`, falls back to UTC). The period is Jan 1 – Nov 30 on the player's own calendar, so a few games near the boundaries can differ by zone.

**Opening Repertoire**

- Openings are grouped by family, both colours together. The family comes from the name in Chess.com's opening URL, matched against the [Lichess openings dataset](https://github.com/lichess-org/chess-openings) (CC0); the ECO code is a backup only when it covers a single family; otherwise the game is left out
- Core repertoire: from the most-played opening down, stopping at the first drop of more than 30%, or at an opening with under 10% of games (the core can be empty)
- No label below 20 recognised-opening games
- Loyalty = core games ÷ recognised-opening games
- Classification cut-offs (75 / 60 / 40 / 25%) are **provisional**. Check them with `node scripts/loyalty.mjs user1 user2 ...`

## Recap insights

| Slide | How it is worked out |
| --- | --- |
| Daily / winning streak | Consecutive calendar days with a game; consecutive wins (a draw ends it) |
| Playing time | Hour and time of day when games ended |
| Total playtime | PGN start to end time; time control if missing. Live games only |
| Best friend | Most-played opponent (at least 2 games) |
| Repertoire evolution | Top opening in Jan–Mar, Apr–Jun, Jul–Sep, Oct–Nov |
| Competitive edge | Opponent more than 25 points above or below, using post-game ratings |
| Playing style | Checks and non-recapture captures compared with opponents'; who struck first. No engine |
| Around the world | Country on up to 100 opponent profiles, loaded in the background |

Roast numbers (`insights.roast`) are calculated but not shown yet; print them with `node scripts/roast.mjs username`.

Not built yet: the optional Stockfish chapter.

## Roadmap

- Next section: TBD

## Structure

```
src/lib/chesscom.ts            API client + types
src/lib/stats.ts               Section 1 + 2 calculations
src/lib/openings.ts            Opening repertoire rules
src/lib/opening-data.json      Families and ECO codes (scripts/build-opening-data.mjs)
scripts/loyalty.mjs            Loyalty figures for calibrating labels
src/lib/insights.ts            Recap insight calculations
src/lib/countries.ts           Opponent countries
src/app/api/countries/         Background countries lookup
src/components/slides.tsx      Slide content
src/lib/wrapped.ts             Fetch + summarize, cached
src/components/Story.tsx       Tap-through story UI
src/components/WrappedGate.tsx 5s minimum loader + sound toggle
src/components/ChessLoader.tsx Knight animation
src/components/ChessScene.tsx  Chess move before each result
src/components/ShareCard.tsx   Share/save screen
src/lib/cards.ts               Canvas share cards
src/lib/beat.ts                Background beat (Web Audio, no files)
src/components/story-habits.css  Section 2 slide styles
src/components/UsernameForm.tsx
src/app/page.tsx               Landing
src/app/wrapped/[username]/    Wrapped route
```