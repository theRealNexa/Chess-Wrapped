import type { ReactNode } from "react";
import type { SceneName } from "./ChessScene";
import { CountUp, delay } from "./Motion";
import type { Countries } from "@/lib/countries";
import { fmt, fmtDate, fmtGameLine, fmtHour, fmtWeekday, monthIndex, MODE_LABEL, MONTHS, toMinutes } from "@/lib/format";
import { RATING_GAP, type EndingCounts, type Endings, type GameRef, type Record3 } from "@/lib/insights";
import type { YearSummary } from "@/lib/stats";

export interface Slide {
  scene: SceneName;
  teaser: string;
  theme: "walnut" | "felt" | "ivory" | "plum" | "ink";
  content: ReactNode;
}

export type CountriesState = Countries | "loading" | "error";

const BAR_MAX_PX = 96;
const TOP_OPENINGS = 4;
/** Fewest games with each colour before White and Black are compared. */
const MIN_PER_COLOUR = 10;
/** Fewest opponents with a located profile before the countries slide talks about shares. */
const MIN_LOCATED = 10;

function Bars({
  rows,
  start = 150,
}: {
  rows: { label: string; value: string; width: number; top?: boolean; note?: string }[];
  start?: number;
}) {
  return (
    <div className="bars">
      {rows.map((row, n) => (
        <div key={row.label} className={`${row.top ? "row top" : "row"} pop`} style={delay(start + n * 130)}>
          <div className="rowhead">
            <span>{row.label}</span>
            <span>{row.value}</span>
          </div>
          <div className="track">
            <div className="fill" style={{ width: `${row.width}%` }} />
          </div>
          {row.note && <small>{row.note}</small>}
        </div>
      ))}
    </div>
  );
}

const wdl = (r: Record3) => `${fmt(r.wins)}W · ${fmt(r.draws)}D · ${fmt(r.losses)}L`;

function Stats({ items, start = 250 }: { items: [string, string][]; start?: number }) {
  return (
    <div className={items.length === 2 ? "split two" : "split"}>
      {items.map(([value, label], n) => (
        <div key={label} className="pop" style={delay(start + n * 140)}>
          <b>{value}</b>
          <span>{label}</span>
        </div>
      ))}
    </div>
  );
}

function range(from: string, to: string) {
  return from === to ? fmtDate(from) : `${fmtDate(from)} → ${fmtDate(to)}`;
}

/** A single game called out on a slide, sliding in from one side. */
function Moment({
  kind,
  tag,
  blurb,
  g,
  from,
  start,
}: {
  kind: "win" | "loss";
  tag: string;
  blurb: string;
  g: GameRef;
  from: "left" | "right";
  start: number;
}) {
  return (
    <div className={`moment ${kind} pop from-${from}`} style={delay(start)}>
      <p className="tag">{tag}</p>
      <p className="blurb">{blurb}</p>
      <div className="who">
        <b>@{g.opponent}</b>
        <span className="rating">{g.oppRating}</span>
      </div>
      <p className="meta">
        {fmtGameLine(g)} · you were {g.myRating}
        {g.url.startsWith("https://") && (
          <>
            {" · "}
            <a href={g.url} target="_blank" rel="noreferrer">review game ↗</a>
          </>
        )}
      </p>
    </div>
  );
}

const END_ROWS: { key: "resign" | "mate" | "time" | "other"; label: string }[] = [
  { key: "resign", label: "Resigned" },
  { key: "mate", label: "Checkmated" },
  { key: "time", label: "Out of time" },
  { key: "other", label: "Other" },
];

/** Left column: how your losses ended (you resigned, were mated, flagged). Right: how your wins ended (they did). */
function EndingsTable({ e }: { e: Endings }) {
  const rows = END_ROWS.filter((r) => r.key !== "other" || e.lost.other + e.won.other > 0);
  const top = (c: EndingCounts) => Math.max(...rows.map((r) => c[r.key]));
  const topLost = top(e.lost);
  const topWon = top(e.won);
  const share = (n: number, total: number) => (total ? `${Math.round((n / total) * 100)}%` : "—");

  return (
    <div className="ends">
      <div className="endrow endhead pop" style={delay(100)}>
        <span />
        <span>Your losses</span>
        <span>Your wins</span>
      </div>
      {rows.map((r, n) => {
        const lost = e.lost[r.key];
        const won = e.won[r.key];
        const at = 250 + n * 160;
        return (
          <div key={r.key} className="endrow pop" style={delay(at)}>
            <div className="cell label">{r.label}</div>
            <div className={lost > 0 && lost === topLost ? "cell lead lost" : "cell"}>
              <CountUp value={lost} delay={at + 150} />
              <small>{share(lost, e.lost.total)}</small>
            </div>
            <div className={won > 0 && won === topWon ? "cell lead" : "cell"}>
              <CountUp value={won} delay={at + 150} />
              <small>{share(won, e.won.total)}</small>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** One line for how you win, one for how you lose. Resigned vs checkmated, unless the clock beats both. */
function endingNarratives({ won, lost }: Endings): string[] {
  const lines: string[] = [];
  if (won.resign + won.mate + won.time > 0) {
    if (won.time > won.resign && won.time > won.mate) {
      lines.push("You win the clock war: more of your wins came on time than by resignation or checkmate.");
    } else if (won.resign > won.mate) {
      lines.push("You give your opponent no choice at all but to resign at your greatness: they resigned in more games than you checkmated.");
    } else if (won.mate > won.resign) {
      lines.push("You see things to the end: your opponents got checkmated more often than they resigned.");
    } else {
      lines.push("Perfectly balanced: as many resignations as checkmates in your wins.");
    }
  }
  if (lost.resign + lost.mate + lost.time > 0) {
    if (lost.time > lost.resign && lost.time > lost.mate) {
      lines.push("The clock is your toughest opponent: you lose more games on time than by resigning or being mated.");
    } else if (lost.resign > lost.mate) {
      lines.push("You know when it’s over: you resigned in more losses than you were checkmated.");
    } else if (lost.mate > lost.resign) {
      lines.push("You never give up: you were checkmated more often than you resigned.");
    } else {
      lines.push("Balanced in defeat: as many resignations as checkmates in your losses.");
    }
  }
  return lines;
}

/** Rounded down, never up, and deliberately loose: this is for fun, not a census. */
function vagueShare(percent: number): string {
  if (percent >= 90) return "Nearly all";
  if (percent >= 50) return "More than half";
  if (percent >= 10) return `Over ${Math.floor(percent / 5) * 5}%`;
  return "A few";
}

/**
 * Where opponents were located, as bars and one rounded sentence: no counts anywhere.
 * Shares are of the sampled opponents whose profile lists a location. "Located" on purpose:
 * a profile shows where someone is, not where they are from.
 */
function CountriesView({ c }: { c: Countries }) {
  const share = (players: number) => (players / c.located) * 100;
  const lead = c.top[0];
  const elsewhere = c.located - c.top.reduce((sum, t) => sum + t.players, 0);
  const rows = [
    ...c.top.map((t, n) => ({ label: t.name, value: "", width: share(t.players), top: n === 0 })),
    ...(elsewhere > 0 ? [{ label: "Elsewhere", value: "", width: share(elsewhere) }] : []),
  ];
  return (
    <>
      <h2 className="mid pop" style={delay(100)}>
        {vagueShare(share(lead.players))} of your opponents were located in {lead.name}.
      </h2>
      <Bars rows={rows} start={400} />
    </>
  );
}

export function buildSlides(d: YearSummary, countries: CountriesState): Slide[] {
  const { total, modes, habits: h, repertoire: r, insights: x } = d;
  const slides: Slide[] = [];
  const add = (scene: SceneName, theme: Slide["theme"], teaser: string, content: ReactNode) =>
    slides.push({ scene, theme, teaser, content });

  // 1. Intro
  add("knight", "walnut", "Setting the board…", <>
    <p className="eyebrow">@{d.username}</p>
    <h1 className="hero">Your Chess Year</h1>
    <p className="sub">{d.periodLabel}</p>
    <p className="hint">Tap to continue · hold to pause</p>
  </>);

  // 2. The year at a glance
  add("rook", "felt", "Counting every game…", <>
    <p className="eyebrow">The year at a glance</p>
    <h2 className="big"><CountUp value={total.games} /></h2>
    <p className="sub">games · {total.winRate}% won</p>
    <Stats items={[[fmt(total.wins), "Won"], [fmt(total.draws), "Drawn"], [fmt(total.losses), "Lost"]]} />
    <div className="ratings" style={{ marginTop: ".75rem" }}>
      {modes.map((m, n) => (
        <div key={m.mode} className="pop" style={delay(700 + n * 120)}>
          <span>{MODE_LABEL[m.mode]}</span>
          <b>{m.currentRating ?? "—"}</b>
          <small>{fmt(m.games)} games</small>
        </div>
      ))}
    </div>
    <p className="hint">Large numbers are your current ratings.</p>
  </>);

  // 3. Total playtime, in minutes
  if (x.playtime.games) {
    const minutes = toMinutes(x.playtime.seconds);
    const hours = Math.round(minutes / 6) / 10;
    add("race", "ivory", "Checking the clock…", <>
      <p className="eyebrow">Total playtime</p>
      <h2 className="big">≈<CountUp value={minutes} duration={1400} /></h2>
      <p className="sub">minutes across {fmt(x.playtime.games)} live games</p>
      <p className="hint pop" style={delay(1200)}>
        {minutes >= 60 && `That’s about ${fmt(hours)} hours. `}
        An estimate. Daily games are left out.
        {x.playtime.estimated > 0 && ` ${fmt(x.playtime.estimated)} games had no timestamps and use their time control.`}
      </p>
    </>);
  }

  // 4. First game of the year
  const first = x.firstGame;
  if (first) {
    const result = first.outcome === "win" ? "You won" : first.outcome === "loss" ? "You lost" : "It ended in a draw";
    add("faceoff", "plum", "Where it all began…", <>
      <p className="eyebrow">First game of the year</p>
      <h2 className="name pop from-left" style={delay(100)}>@{first.opponent}</h2>
      <p className="sub pop" style={delay(450)}>{fmtGameLine(first)}</p>
      <Stats items={[[String(first.myRating), "Your rating"], [String(first.oppRating), "Their rating"]]} start={750} />
      <p className="mid pop" style={{ ...delay(1200), marginTop: "1.25rem", marginBottom: 0 }}>{result}.</p>
    </>);
  }

  // 5. Peak activity: busiest month with the monthly bars
  const maxMonth = Math.max(...h.monthly, 1);
  add("tour", "ink", "One month stood out…", <>
    <p className="eyebrow">Peak activity</p>
    <h2 className="name pop from-left" style={delay(100)}>{h.mostActiveMonth !== null ? MONTHS[h.mostActiveMonth] : "—"}</h2>
    {h.mostActiveMonth !== null && <p className="sub pop" style={delay(350)}>{fmt(h.monthly[h.mostActiveMonth])} games</p>}
    <div className="months">
      {h.monthly.map((g, n) => (
        <div key={n} className={n === h.mostActiveMonth ? "mcol top" : "mcol"}>
          <div
            className="mbar"
            style={{ height: `${Math.max(3, (g / maxMonth) * BAR_MAX_PX)}px`, animationDelay: `${300 + n * 70}ms` }}
          />
          <span>{MONTHS[n][0]}</span>
        </div>
      ))}
    </div>
    <p className="hint">Games per month, January to November.</p>
  </>);

  // 6. Busiest day, on its own: it can fall in a different month from the busiest month
  if (h.busiestDay) {
    const day = h.busiestDay;
    const dayMonth = monthIndex(day.date);
    const sameMonth = h.mostActiveMonth === dayMonth;
    add("bishop", "walnut", "Then one day got out of hand…", <>
      <p className="eyebrow">Busiest day</p>
      <h2 className="name pop from-right" style={delay(100)}>{fmtDate(day.date)}</h2>
      <p className="sub pop" style={delay(350)}>{fmtWeekday(day.date)}</p>
      <h2 className="big pop zoom" style={{ ...delay(600), marginTop: "1.25rem" }}>
        <CountUp value={day.games} delay={600} />
      </h2>
      <p className="sub pop" style={delay(950)}>{day.games === 1 ? "game" : "games"} in a single day</p>
      {h.mostActiveMonth !== null && (
        <p className="hint pop" style={delay(1300)}>
          {sameMonth
            ? `It fell in ${MONTHS[dayMonth]}, your busiest month too.`
            : `Your busiest month was ${MONTHS[h.mostActiveMonth]}, but your busiest day landed in ${MONTHS[dayMonth]}.`}
        </p>
      )}
    </>);
  }

  // 7. Longest streak kept
  if (x.dailyStreak) {
    add("queen", "felt", "How long did you keep showing up?", <>
      <p className="eyebrow">Longest streak kept</p>
      <h2 className="big"><CountUp value={x.dailyStreak.days} /></h2>
      <p className="sub">{x.dailyStreak.days === 1 ? "day" : "days in a row"} with at least one game</p>
      <p className="hint pop" style={delay(900)}>
        {range(x.dailyStreak.from, x.dailyStreak.to)} · {fmt(h.activeDays)} active days in total
      </p>
    </>);
  }

  // 8. Winning streak and losing streak, side by side
  const winRun = x.winStreak;
  const lossRun = x.lossStreak;
  add("mate", "plum", "Hot streaks and cold ones…", <>
    <p className="eyebrow">Your best run and your worst</p>
    <div className="versus">
      <div className="w pop from-left" style={delay(200)}>
        <i>Winning streak</i>
        <b><CountUp value={winRun?.games ?? 0} delay={350} /></b>
        <span>{winRun?.games === 1 ? "win" : "wins"} in a row</span>
        {winRun && <small>{range(winRun.from, winRun.to)}</small>}
      </div>
      <div className="l pop from-right" style={delay(550)}>
        <i>Losing streak</i>
        <b><CountUp value={lossRun?.games ?? 0} delay={700} /></b>
        <span>{lossRun?.games === 1 ? "loss" : "losses"} in a row</span>
        {lossRun && <small>{range(lossRun.from, lossRun.to)}</small>}
      </div>
    </div>
    <p className="hint">A draw ends either run.</p>
  </>);

  // 9. David and Goliath, and the moment of weakness
  if (x.bestWin || x.worstLoss) {
    add("royal", "ink", "Two games you won’t forget…", <>
      <div className="duel">
        {x.bestWin && (
          <Moment
            kind="win"
            tag="Your David and Goliath moment"
            blurb="The highest-rated player you beat"
            g={x.bestWin}
            from="left"
            start={150}
          />
        )}
        {x.worstLoss && (
          <Moment
            kind="loss"
            tag="Your moment of weakness"
            blurb="The lowest-rated player who beat you"
            g={x.worstLoss}
            from="right"
            start={750}
          />
        )}
      </div>
      <p className="hint">Ratings are as recorded in each game, in that game’s mode.</p>
    </>);
  }

  // 10. Competitive edge
  const { higher, similar, lower } = x.edge;
  add("rook", "walnut", "Giants and underdogs…", <>
    <p className="eyebrow">Competitive edge</p>
    <h2 className="mid">Your win rate by opponent strength</h2>
    <Bars rows={([["Higher rated", higher], ["Similar", similar], ["Lower rated", lower]] as const).map(([label, rec]) => ({
      label,
      value: rec.games ? `${rec.winRate}%` : "—",
      width: rec.winRate,
      top: label === "Higher rated",
      note: wdl(rec),
    }))} />
    <p className="hint">“Similar” means within {RATING_GAP} points, using ratings recorded after each game.</p>
  </>);

  // 11. White vs Black as a comparison, not two raw win rates
  const { white, black } = h;
  const enoughColours = white.games >= MIN_PER_COLOUR && black.games >= MIN_PER_COLOUR;
  const gap = Math.round((black.winRate - white.winRate) * 10) / 10;
  const better = gap > 0 ? "Black" : "White";
  const worse = gap > 0 ? "White" : "Black";
  const colourBars = (
    <div style={{ marginTop: "1.25rem" }}>
      <Bars start={1000} rows={[
        { label: "White", value: `${white.winRate}%`, width: white.winRate, top: better === "White", note: `${fmt(white.games)} games` },
        { label: "Black", value: `${black.winRate}%`, width: black.winRate, top: better === "Black", note: `${fmt(black.games)} games` },
      ]} />
    </div>
  );
  add("faceoff", "felt", "Light or dark?", <>
    <p className="eyebrow">White vs Black</p>
    {!enoughColours ? (
      <>
        <h2 className="mid">Not enough games to compare</h2>
        <p className="sub">
          It takes at least {MIN_PER_COLOUR} games with each colour. You played {fmt(white.games)} as White and {fmt(black.games)} as Black.
        </p>
      </>
    ) : Math.abs(gap) < 0.5 ? (
      <>
        <h2 className="mid pop" style={delay(100)}>The same player either way</h2>
        <p className="sub pop" style={delay(400)}>Your win rate is within half a point as White and as Black.</p>
        {colourBars}
      </>
    ) : (
      <>
        <h2 className="mid pop" style={delay(100)}>You win more as {better}</h2>
        <h2 className="big pop zoom" style={delay(400)}>
          +<CountUp value={Math.abs(gap)} delay={400} decimals={1} />%
        </h2>
        <p className="sub pop" style={delay(800)}>higher win rate as {better} than as {worse}</p>
        {colourBars}
      </>
    )}
    {enoughColours && <p className="hint">Percentage points between the two win rates.</p>}
  </>);

  // 12. How games end: resigned vs checkmated, for your losses and your wins
  if (x.endings) {
    const notes = endingNarratives(x.endings);
    add("mate", "ivory", "And how did it all end?", <>
      <p className="eyebrow">How your games end</p>
      <EndingsTable e={x.endings} />
      {notes.map((line, n) => (
        <p key={n} className="endnote pop" style={delay(1100 + n * 350)}>{line}</p>
      ))}
      <p className="hint">Losses: you resigned, were mated or flagged. Wins: your opponent did. Draws aren’t counted.</p>
    </>);
  }

  // Playing time of day
  if (x.peakHour) {
    const favourite = h.mostActiveTimeOfDay !== null ? h.timeOfDay[h.mostActiveTimeOfDay] : null;
    add("queen", "plum", "When do you strike?", <>
      <p className="eyebrow">Playing time</p>
      <h2 className="name">{fmtHour(x.peakHour.hour)}–{fmtHour((x.peakHour.hour + 1) % 24)}</h2>
      <p className="sub">your most active hour · {fmt(x.peakHour.games)} games</p>
      <div style={{ marginTop: "1.25rem" }}>
        <Bars rows={h.timeOfDay.map((t) => ({
          label: t.label,
          value: fmt(t.games),
          width: total.games ? (t.games / total.games) * 100 : 0,
          top: t.label === favourite?.label,
        }))} />
      </div>
      <p className="hint">Based on when games ended · {h.timeZone}</p>
    </>);
  }

  const fav = x.favouriteOpening;
  if (fav) {
    add("promotion", "ink", "Your go-to first moves…", <>
      <p className="eyebrow">Favourite opening</p>
      <h2 className="name">{fav.name}</h2>
      <p className="sub">{fmt(fav.games)} games · {fav.winRate}% won</p>
      <Stats items={[[fmt(fav.wins), "Won"], [fmt(fav.draws), "Drawn"], [fmt(fav.losses), "Lost"]]} />
    </>);
  }

  if (r) {
    add("knight", "walnut", "Loyal, or always experimenting?", <>
      <p className="eyebrow">Opening diversity</p>
      <h2 className="name">{r.classification ?? "Too early to say"}</h2>
      <p className="sub">
        {fmt(r.distinct)} openings explored
        {r.classification && ` · ${r.loyalty}% of games in your ${fmt(r.coreSize)}-opening core`}
      </p>
      <div style={{ marginTop: "1.25rem" }}>
        <Bars rows={r.ranked.slice(0, TOP_OPENINGS).map((o, n) => ({
          label: o.name,
          value: fmt(o.games),
          width: (o.games / r.ranked[0].games) * 100,
          top: r.classification !== null && n < r.coreSize,
        }))} />
      </div>
      <p className="hint">{r.classification ? "Bright bars are your core. Labels are provisional." : r.meaning}</p>
    </>);
  }

  if (x.evolution.length > 1) {
    const changes = new Set(x.evolution.map((q) => q.opening)).size;
    add("tour", "felt", "Did your taste change?", <>
      <p className="eyebrow">Repertoire evolution</p>
      <h2 className="mid">{changes === 1 ? "One favourite all year" : `${changes} different favourites`}</h2>
      <Bars rows={x.evolution.map((q) => ({
        label: q.label,
        value: `${q.share}%`,
        width: q.share,
        top: q.opening === fav?.name,
        note: q.opening,
      }))} />
      <p className="hint">Top opening in each part of the year, and its share of games then.</p>
    </>);
  }

  const s = x.style;
  if (s) {
    // Don't present a near coin-flip as a strong tendency
    const close = [
      Math.abs(s.forcing - s.opponentForcing) < 1 && "aggression",
      Math.abs(s.firstStrike - 50) < 3 && "initiative",
    ].filter(Boolean);
    add("mate", "ivory", "How do you like to fight?", <>
      <p className="eyebrow">Playing style</p>
      <h2 className="name">{s.tone} &amp; {s.initiative.toLowerCase()}</h2>
      <Stats items={[[`${s.forcing}%`, `Your forcing moves (theirs ${s.opponentForcing}%)`], [`${s.firstStrike}%`, "Games you struck first"]]} />
      <p className="hint">
        {close.length > 0 && `Close call on ${close.join(" and ")}. `}
        A rough read from {fmt(s.games)} games, without an engine. Forcing = checks and captures, not counting recaptures.
      </p>
    </>);
  }

  const friend = x.bestFriend;
  add("royal", "plum", "One name kept coming back…", <>
    <p className="eyebrow">Best friend</p>
    <h2 className="name">{friend ? `@${friend.name}` : "No rematches"}</h2>
    {friend ? (
      <>
        <p className="sub">{fmt(friend.games)} games together</p>
        <Stats items={[[fmt(friend.wins), "You won"], [fmt(friend.draws), "Drawn"], [fmt(friend.losses), "They won"]]} />
      </>
    ) : (
      <p className="sub">You never played the same opponent twice.</p>
    )}
  </>);

  // Chess around the world: where opponents were located. Bars and a rounded sentence, never counts.
  add("race", "ink", "Where in the world were they?", <>
    <p className="eyebrow">Chess around the world</p>
    {typeof countries === "string" ? (
      <p className="sub">
        {countries === "loading" ? "Still reading opponent profiles… tap back in a moment." : "Couldn’t read opponent profiles this time."}
      </p>
    ) : countries.located >= MIN_LOCATED ? (
      <CountriesView c={countries} />
    ) : countries.located > 0 ? (
      <p className="sub">Hardly anyone lists a location, so your opponents stay a mystery.</p>
    ) : (
      <p className="sub">Your opponents are keeping their locations to themselves.</p>
    )}
  </>);

  return slides;
}