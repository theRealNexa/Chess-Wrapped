# Chess-Wrapped

Your chess year, wrapped: a story-style recap built from the public Chess.com API.

**Reporting period:** January 1 – November 30, 2026 · **Modes:** Bullet, Blitz, Rapid, Daily · standard chess only (no variants)

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000, enter a Chess.com username.

## Status

**Section 1 — Your Chess Year at a Glance** (MVP)

- Total games, wins / draws / losses, win / draw / loss rates
- Mode breakdown and most-played mode
- Current and best rating per mode

### Data sources

| Endpoint | Used for |
| --- | --- |
| `/pub/player/{username}/stats` | Current and best ratings (all-time, **not** limited to the period) |
| `/pub/player/{username}/games/{year}/{month}` | Period totals (Jan–Nov 2026), the source of truth for all counts |

Notes: games are filtered by `end_time` and de-duplicated by game URL; archives are fetched serially and cached for 12 hours, per Chess.com's API guidance.

## Roadmap

- **Section 2 — Your Playing Habits:** most active month/day/time, games per day, White vs Black win rates, most-played time control

## Structure

```
src/lib/chesscom.ts            API client + types
src/lib/stats.ts               Section 1 calculations
src/components/Story.tsx       Tap-through story UI
src/components/UsernameForm.tsx
src/app/page.tsx               Landing
src/app/wrapped/[username]/    Wrapped route
```