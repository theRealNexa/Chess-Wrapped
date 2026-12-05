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

## Slide order

1. Intro
2. The year at a glance
3. Total playtime (minutes)
4. First game of the year
5. Peak activity (busiest month + monthly bars)
6. Busiest day
7. Longest game streak
8. Winning streak and losing streak, side by side
9. David and Goliath moment + moment of weakness
10. Competitive edge
11. White vs Black win-rate comparison
12. How your games end (resigned vs checkmated, for losses and wins)
13. Playing time
14. Favourite opening
15. Opening diversity
16. Repertoire evolution
17. Best friend
18. Chess around the world
19. Share card

Slides with more than one thing on them animate their entries (staggered pop-ins, slides from the sides, count-up numbers). Styles are in `story-motion.css`, and motion is switched off for visitors who prefer reduced motion.

## Recap insights

| Slide | How it is worked out |
| --- | --- |
| Total playtime | PGN start to end time; time control if missing. Live games only. Shown in minutes |
| First game | Earliest game in the period by end time |
| Busiest day | Day with the most games, shown separately from the busiest month, so the two can differ |
| Longest game streak | Consecutive calendar days with a game. Not the Chess.com streak, which also counts other activity |
| Winning / losing streak | Consecutive wins; consecutive losses. A draw ends either run |
| David and Goliath | Highest-rated opponent you beat (rating recorded in that game; earliest game wins a tie) |
| Moment of weakness | Lowest-rated opponent who beat you (same rules) |
| Competitive edge | Opponent more than 25 points above or below, using post-game ratings |
| White vs Black | Black win rate minus White win rate, in percentage points. Needs 10+ games with each colour |
| How your games end | Chess.com result codes: your losses by how *you* lost (resigned, checkmated, timeout), your wins by how *they* lost. Draws aren't counted |
| Playing time | Hour and time of day when games ended |
| Best friend | Most-played opponent (at least 2 games) |
| Repertoire evolution | Top opening in Jan–Mar, Apr–Jun, Jul–Sep, Oct–Nov |
| Around the world | Country on up to 100 opponent profiles, loaded in the background |

Known limits: a day counts when a game *ends* on it, so daily (correspondence) games only count on the day they finish, and a game that runs past midnight counts for the next day. Ratings from different modes are not comparable, so the upset and weakness slides show each game's mode.

Not built yet: the optional Stockfish chapter.

## Compare and challenge

- Sharing or saving a card also copies its link: a recap card links to `/wrapped/username?card=1`, a comparison card to `/compare/a/b`
- `/compare/a/b`: side-by-side figures for two players, from the same summaries as the story, plus a shareable comparison card
- `/challenge/username`: a link to send; the visitor enters their name and sees the comparison
- Not built: visitor counter and leaderboard (they need a database)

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
src/lib/format.ts              Number, date and game-line formatting
src/app/api/countries/         Background countries lookup
src/components/slides.tsx      Slide content and order
src/components/Motion.tsx      Staggered-entry delay helper + CountUp
src/lib/wrapped.ts             Fetch + summarize, cached
src/components/Story.tsx       Tap-through story UI
src/components/WrappedGate.tsx 5s minimum loader + sound toggle
src/components/ChessLoader.tsx Knight animation
src/components/ChessScene.tsx  Chess move before each result
src/components/ShareCard.tsx   Share/save screen
src/lib/cards.ts               Canvas share cards
src/lib/beat.ts                Background beat (Web Audio, no files)
src/components/story-habits.css  Section 2 slide styles
src/components/story-motion.css  Entry animations, streak / duel / endings styles
src/components/UsernameForm.tsx
src/app/page.tsx               Landing
src/app/wrapped/[username]/    Wrapped route
```