# ChessReviewed

Rewind your chess year: a story-style recap of a Chess.com player's 2026, with shareable cards and head-to-head comparison.

**Period:** January 1 to November 30, 2026 · **Modes:** Bullet, Blitz, Rapid, Daily · standard chess only (no variants)

Built with Next.js (App Router), React and TypeScript on the public Chess.com API. No API key. The only thing stored is the visitor counter, in an optional free Upstash Redis database. Not affiliated with Chess.com.

## Run it

Needs Node 20.9 or newer.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm start        # serve the build
npm test         # run the tests once (npm run test:watch to keep them running)
```

The tests run on Vitest and need Node 20.19 or newer, or 22.12 or newer.

## Visitor counter (optional)

The landing page shows how many different players have reviewed their year, and a strip of the last ten. It needs two environment variables, listed in `.env.example`:

- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`

Create a free Redis database at upstash.com and copy its REST URL and token. Put them in `.env.local` on your machine (never commit it) and in your host's environment settings. Without them the app works as normal and the counter is hidden.

A player is counted once their recap has loaded successfully, by lower-case username, in a Redis set (`boardreview:players`, a name kept from an earlier version of the project so the existing count carries over), so refreshes and repeat visits don't raise the number. Failed lookups, unknown players and players with no games are not counted. The count on the landing page is read at most once a minute.

## Pages

| Route | What it does |
| --- | --- |
| `/` | Enter a username to review your year, or compare it with someone else's |
| `/wrapped/{username}` | The story, ending on a share card. `?card=1` opens straight on the card |
| `/compare/{a}/{b}` | Two players side by side, with a shareable comparison card |
| `/challenge/{username}` | A link to send: the visitor enters their name and sees the comparison |
| `/api/countries/{username}` | Background lookup of where opponents were located |

Pages that read days or hours take `?tz=` (an IANA time zone such as `Africa/Lagos`).

## The story

Tap right or left to move, hold to pause. Each slide opens with a short chess move. A loader shows for at least 2 seconds, and a background beat can be switched off.

1. Intro
2. The year at a glance (games, results, current ratings)
3. Total playtime
4. First game of the year
5. Busiest month, with monthly bars
6. Busiest day
7. Longest game streak
8. Winning and losing streaks
9. Best win and worst loss
10. Win rate by opponent strength
11. White vs Black
12. How your games end
13. Most active hour and time of day
14. Favourite opening
15. Opening diversity
16. How your openings changed
17. Best friend
18. Where your opponents were located
19. Share card

A slide is skipped when there isn't enough data for it.

## Share cards

Three designs, each in three colours (Walnut, Felt, Ivory):

| Design | Features |
| --- | --- |
| **Board** (default) | Games, win rate, playtime, active days, game streak, main mode, opening type, favourite opening, games by month |
| **Headline** | Best win in large type, then winning streak, win rate, games, busiest day, most active hour, opponents' most common location, best friend |
| **Scoresheet** | Games, wins/draws/losses, win rate, best win, winning streak, game streak, active days, playtime, main mode, best month, favourite opening, opening type, best friend |

Without any win, Headline leads with games played. The location shows once at least 10 sampled opponents list one.

Sharing or saving a card also copies its link: `/wrapped/{username}?card=1` for a recap card (it opens on the Board design), `/compare/{a}/{b}` for a comparison card. The phone share sheet needs HTTPS; elsewhere Share saves the image.

## Comparison

Compares games, win rate, time played, active days, game streak, win streak, giant-killer gap (how far above your rating your best win was), openings tried and current ratings. Favourite opening and main mode are shown but not scored. Each player's score is the number of rows they lead.

## How the numbers are worked out

| Figure | Rule |
| --- | --- |
| Playtime | PGN start to end time, or an estimate from the time control. Live games only |
| Game streak | Consecutive calendar days with a game. **Not** the Chess.com streak, which also counts other activity the public API doesn't provide |
| Winning / losing streak | Consecutive wins or losses. A draw ends either run |
| Best win / worst loss | Highest-rated opponent beaten / lowest-rated opponent lost to, using the rating recorded in that game |
| Opponent strength | "Higher" or "lower" means more than 25 points away, using post-game ratings |
| White vs Black | Difference between the two win rates. Needs 10+ games with each colour |
| How games end | Chess.com result codes: losses by how you lost, wins by how your opponent lost |
| Most active hour | Hour in which games ended |
| Best friend | Most-played opponent (at least 2 games) |
| Opening changes | Top opening in Jan–Mar, Apr–Jun, Jul–Sep, Oct–Nov |
| Locations | Country on up to 40 opponent profiles |
| Current ratings | From the player's stats today, read fresh on every visit, **not** limited to the period |

**Openings** are grouped by family, both colours together. The family comes from the name in Chess.com's opening URL, matched against the [Lichess openings dataset](https://github.com/lichess-org/chess-openings) (CC0). The ECO code is a backup only when it covers a single family; otherwise the game is left out.

**Opening type:** the core repertoire runs from the most-played opening down, stopping at the first drop of more than 30%, or at an opening with under 10% of games. Loyalty is core games divided by recognised-opening games. No label is given below 20 such games. The cut-offs (75 / 60 / 40 / 25%) are **provisional**.

**Known limits**

- A day counts when a game *ends* on it, so daily games count on the day they finish.
- Ratings from different modes are not comparable.
- Days and hours use the visitor's time zone (UTC if none is given), so a few games near the period's edges can differ by zone.

## Data and caching

| Chess.com endpoint | Used for |
| --- | --- |
| `/pub/player/{username}/stats` | Current ratings, and whether the player exists. Read fresh on every visit |
| `/pub/player/{username}/games/{year}/{month}` | Everything about the games |
| `/pub/player/{username}` | Opponent locations |

- Requests are made one at a time, as Chess.com asks. A rate limit, server error or network failure is tried 3 times, then an error is shown instead of partial totals.
- Chess.com files games by UTC month, but the period is read on the player's own calendar. A player ahead of UTC (Lagos, Europe, Asia) also reads December 2025, for the first hours of Jan 1. A player behind UTC (the Americas) also reads December 2026, for the evening of Nov 30. Everyone else reads January to November only.
- Games are cached month by month, by player, so a visit from another time zone reuses them. A month is kept for 30 days once it has ended, and for 12 hours before that. Only the fields the numbers use are stored (the PGN is cut to its time and opening tags), so a month fits Next's 2MB limit. A month that still doesn't fit is read each time.
- The computed summary, without ratings, is cached for 12 hours per player and time zone. Change its key name in `src/lib/wrapped.ts` whenever the summary's shape or rules change.
- Opponent countries are cached for 30 days per player.
- Cache keys are built by `stableCache` in `src/lib/cache.ts` from a name and the arguments only. Next would otherwise include the function's compiled text, which differs between the page and the API route, so the route would not find the page's cached data.

## Structure

```
src/app/page.tsx               Landing page
src/app/wrapped/[username]/    Story route
src/app/compare/[a]/[b]/       Comparison route
src/app/challenge/[username]/  Challenge link route
src/app/api/countries/         Opponent locations lookup

src/lib/chesscom.ts            API client, period, archive months and retries
src/lib/cache.ts               Data cache wrapper and lifetimes
src/lib/games.ts               Games by month, through the cache
src/lib/ratings.ts             Adds today's ratings to a summary
src/lib/wrapped.ts             Summary and ratings for a player
src/lib/stats.ts               Totals and playing habits
src/lib/insights.ts            Streaks, notable games, opponents, playtime
src/lib/openings.ts            Opening families and repertoire rules
src/lib/opening-data.json      Families and ECO codes
src/lib/countries.ts           Reads opponent profiles (server only)
src/lib/countries-shared.ts    Location types and threshold
src/lib/counter.ts             Visitor counter in Upstash Redis (server only)
src/lib/cards.ts               Recap card designs (canvas)
src/lib/compare.ts             Comparison rows
src/lib/compare-card.ts        Comparison card (canvas)
src/lib/username.ts            Username rules and compare links
src/lib/format.ts              Number, date and game formatting
src/lib/beat.ts                Background beat (Web Audio, no files)

src/components/Story.tsx       Tap-through story
src/components/slides.tsx      Slide content and order
src/components/WrappedGate.tsx Loader and sound toggle
src/components/WrappedCount.tsx Players-wrapped line on the landing page
src/components/ShareCard.tsx   Recap card screen
src/components/CompareCard.tsx Comparison card screen
src/components/useCardShare.ts Share, save and copy the link

src/lib/*.test.ts              Tests, next to the code they cover
src/lib/__fixtures__/          Builders for Chess.com games used by the tests
scripts/build-opening-data.mjs Rebuilds opening-data.json from a clone of the dataset
scripts/loyalty.mjs            Loyalty figures for calibrating opening types
```

Both scripts need Node 22.18 or newer, for example `node scripts/loyalty.mjs user1 user2`.

## Not built yet

- Leaderboard (needs more stored per player than the counter keeps)
- Roast-style personality slides
- Optional Stockfish chapter

Some figures are calculated but not shown anywhere yet: best ratings, most active weekday, average games per active day and most-played time controls.