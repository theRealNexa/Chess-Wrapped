import type { ReactNode } from "react";
import type { SceneName } from "./ChessScene";
import type { Countries } from "@/lib/countries";
import { fmt, fmtDate, fmtDuration, fmtHour, MODE_LABEL, MONTHS } from "@/lib/format";
import { RATING_GAP, type Record3 } from "@/lib/insights";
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

function Bars({ rows }: { rows: { label: string; value: string; width: number; top?: boolean; note?: string }[] }) {
  return (
    <div className="bars">
      {rows.map((row) => (
        <div key={row.label} className={row.top ? "row top" : "row"}>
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

function Stats({ items }: { items: [string, string][] }) {
  return (
    <div className={items.length === 2 ? "split two" : "split"}>
      {items.map(([value, label]) => (
        <div key={label}>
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

export function buildSlides(d: YearSummary, countries: CountriesState): Slide[] {
  const { total, modes, habits: h, repertoire: r, insights: x } = d;
  const slides: Slide[] = [];
  const add = (scene: SceneName, theme: Slide["theme"], teaser: string, content: ReactNode) =>
    slides.push({ scene, theme, teaser, content });

  add("knight", "walnut", "Setting the board…", <>
    <p className="eyebrow">@{d.username}</p>
    <h1 className="hero">Your Chess Year</h1>
    <p className="sub">{d.periodLabel}</p>
    <p className="hint">Tap to continue · hold to pause</p>
  </>);

  // All the basic Chess.com figures, on one slide
  add("rook", "felt", "Counting every game…", <>
    <p className="eyebrow">The year at a glance</p>
    <h2 className="big">{fmt(total.games)}</h2>
    <p className="sub">games · {total.winRate}% won</p>
    <Stats items={[[fmt(total.wins), "Won"], [fmt(total.draws), "Drawn"], [fmt(total.losses), "Lost"]]} />
    <div className="ratings" style={{ marginTop: ".75rem" }}>
      {modes.map((m) => (
        <div key={m.mode}>
          <span>{MODE_LABEL[m.mode]}</span>
          <b>{m.currentRating ?? "—"}</b>
          <small>{fmt(m.games)} games</small>
        </div>
      ))}
    </div>
    <p className="hint">Large numbers are your current ratings.</p>
  </>);

  const maxMonth = Math.max(...h.monthly, 1);
  add("tour", "plum", "One month stood out…", <>
    <p className="eyebrow">Peak activity</p>
    <h2 className="name">{h.mostActiveMonth !== null ? MONTHS[h.mostActiveMonth] : "—"}</h2>
    {h.mostActiveMonth !== null && <p className="sub">{fmt(h.monthly[h.mostActiveMonth])} games</p>}
    <div className="months">
      {h.monthly.map((g, n) => (
        <div key={n} className={n === h.mostActiveMonth ? "mcol top" : "mcol"}>
          <div className="mbar" style={{ height: `${Math.max(3, (g / maxMonth) * BAR_MAX_PX)}px` }} />
          <span>{MONTHS[n][0]}</span>
        </div>
      ))}
    </div>
    {h.busiestDay && <p className="hint">Busiest day: {fmtDate(h.busiestDay.date)} · {fmt(h.busiestDay.games)} games</p>}
  </>);

  if (x.dailyStreak) {
    add("bishop", "ink", "How long did you keep showing up?", <>
      <p className="eyebrow">Daily streak</p>
      <h2 className="big">{fmt(x.dailyStreak.days)}</h2>
      <p className="sub">{x.dailyStreak.days === 1 ? "day" : "days in a row"} with at least one game</p>
      <p className="hint">{range(x.dailyStreak.from, x.dailyStreak.to)} · {fmt(h.activeDays)} active days in total</p>
    </>);
  }

  add("mate", "walnut", "Then you went on a run…", <>
    <p className="eyebrow">Winning streak</p>
    <h2 className="big">{fmt(x.winStreak?.games ?? 0)}</h2>
    <p className="sub">{x.winStreak?.games === 1 ? "win" : "wins in a row"}</p>
    {x.winStreak && <p className="hint">{range(x.winStreak.from, x.winStreak.to)}</p>}
  </>);

  if (x.peakHour) {
    const favourite = h.mostActiveTimeOfDay !== null ? h.timeOfDay[h.mostActiveTimeOfDay] : null;
    add("queen", "felt", "When do you strike?", <>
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

  if (x.playtime.games) {
    add("race", "ivory", "Checking the clock…", <>
      <p className="eyebrow">Total playtime</p>
      <h2 className="big">≈{fmtDuration(x.playtime.seconds)}</h2>
      <p className="sub">across {fmt(x.playtime.games)} live games</p>
      <p className="hint">
        An estimate. Daily games are left out.
        {x.playtime.estimated > 0 && ` ${fmt(x.playtime.estimated)} games had no timestamps and use their time control.`}
      </p>
    </>);
  }

  const { white, black } = h;
  add("faceoff", "walnut", "Light or dark?", <>
    <p className="eyebrow">Most played colour</p>
    <h2 className="name">{white.games === black.games ? "Dead even" : white.games > black.games ? "White" : "Black"}</h2>
    <Stats items={[[fmt(white.games), `White · ${white.winRate}% won`], [fmt(black.games), `Black · ${black.winRate}% won`]]} />
  </>);

  const fav = x.favouriteOpening;
  if (fav) {
    add("promotion", "plum", "Your go-to first moves…", <>
      <p className="eyebrow">Favourite opening</p>
      <h2 className="name">{fav.name}</h2>
      <p className="sub">{fmt(fav.games)} games · {fav.winRate}% won</p>
      <Stats items={[[fmt(fav.wins), "Won"], [fmt(fav.draws), "Drawn"], [fmt(fav.losses), "Lost"]]} />
    </>);
  }

  if (r) {
    add("knight", "ink", "Loyal, or always experimenting?", <>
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

  const friend = x.bestFriend;
  add("royal", "walnut", "One name kept coming back…", <>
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

  add("race", "ink", "Where did they come from?", <>
    <p className="eyebrow">Chess around the world</p>
    {typeof countries === "string" ? (
      <p className="sub">
        {countries === "loading" ? "Still reading opponent profiles… tap back in a moment." : "Couldn’t read opponent profiles this time."}
      </p>
    ) : countries.top.length ? (
      <>
        <h2 className="mid">{countries.total} {countries.total === 1 ? "country" : "countries"} faced you</h2>
        <Bars rows={countries.top.map((c, n) => ({
          label: c.name,
          value: fmt(c.players),
          width: (c.players / countries.top[0].players) * 100,
          top: n === 0,
        }))} />
        <p className="hint">
          Opponents per country, from {fmt(countries.located)} profiles with a location. Checked {fmt(countries.checked)} of{" "}
          {fmt(x.opponents)} opponents.
        </p>
      </>
    ) : (
      <p className="sub">None of the profiles checked had a country.</p>
    )}
  </>);

  const { higher, similar, lower } = x.edge;
  add("rook", "ivory", "Giants and underdogs…", <>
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

  const s = x.style;
  if (s) {
    // Don't present a near coin-flip as a strong tendency
    const close = [
      Math.abs(s.forcing - s.opponentForcing) < 1 && "aggression",
      Math.abs(s.firstStrike - 50) < 3 && "initiative",
    ].filter(Boolean);
    add("mate", "plum", "How do you like to fight?", <>
      <p className="eyebrow">Playing style</p>
      <h2 className="name">{s.tone} &amp; {s.initiative.toLowerCase()}</h2>
      <Stats items={[[`${s.forcing}%`, `Your forcing moves (theirs ${s.opponentForcing}%)`], [`${s.firstStrike}%`, "Games you struck first"]]} />
      <p className="hint">
        {close.length > 0 && `Close call on ${close.join(" and ")}. `}
        A rough read from {fmt(s.games)} games, without an engine. Forcing = checks and captures, not counting recaptures.
      </p>
    </>);
  }

  return slides;
}
