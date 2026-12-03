"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import ChessScene, { type SceneName } from "./ChessScene";
import ShareCard from "./ShareCard";
import type { YearSummary } from "@/lib/stats";
import "./story-habits.css";

const INTRO_MS = 1800; // chess move before the result lands
const READ_MS = 5500;
const HOLD_MS = 200; // press longer than this = hold-to-pause, not a tap
const LEFT_ZONE = 0.3; // left 30% of the screen goes back, the rest goes forward
const LABEL = { bullet: "Bullet", blitz: "Blitz", rapid: "Rapid", daily: "Daily" } as const;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const BAR_MAX_PX = 96;
const TOP_OPENINGS = 5;
const fmt = (n: number) => n.toLocaleString("en-US");

/** "2026-03-14" -> "Mar 14" */
function fmtDate(iso: string) {
  const [, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1].slice(0, 3)} ${d}`;
}

interface Slide {
  scene: SceneName;
  teaser: string;
  theme: "walnut" | "felt" | "ivory" | "plum" | "ink";
  content: ReactNode;
}

const INTROS: Omit<Slide, "content">[] = [
  { scene: "knight", teaser: "Setting the board…", theme: "walnut" },
  { scene: "rook", teaser: "Counting every game…", theme: "felt" },
  { scene: "promotion", teaser: "How often did you win?", theme: "ivory" },
  { scene: "race", teaser: "Which clock suits you?", theme: "plum" },
  { scene: "royal", teaser: "Where do you stand?", theme: "ink" },
  { scene: "tour", teaser: "One month stood out…", theme: "felt" },
  { scene: "bishop", teaser: "When do you strike?", theme: "walnut" },
  { scene: "faceoff", teaser: "Light or dark?", theme: "ivory" },
  { scene: "queen", teaser: "Your favourite tempo…", theme: "plum" },
  { scene: "mate", teaser: "Loyal, or always experimenting?", theme: "ink" },
  { scene: "knight", teaser: "Opening the playbook…", theme: "felt" },
];

function buildSlides(d: YearSummary): Slide[] {
  const { total, modes, mostPlayed, habits: h, repertoire: r } = d;
  const top = modes.find((m) => m.mode === mostPlayed);

  const maxMonth = Math.max(...h.monthly, 1);
  const busiestTime = h.mostActiveTimeOfDay !== null ? h.timeOfDay[h.mostActiveTimeOfDay] : null;
  const topTimeIdx = h.mostActiveTimeOfDay;
  const bw = h.white.winRate;
  const bb = h.black.winRate;
  const colorHeadline =
    h.white.games === 0 || h.black.games === 0
      ? "White or Black?"
      : bw === bb
        ? "Equally strong with both colors"
        : `You win more as ${bw > bb ? "White" : "Black"}`;

  const bodies: ReactNode[] = [
    // 1. Welcome
    <>
      <p className="eyebrow">@{d.username}</p>
      <h1 className="hero">Your Chess Year</h1>
      <p className="sub">{d.periodLabel}</p>
      <p className="hint">Tap to continue · hold to pause</p>
    </>,

    // 2. Games played
    <>
      <p className="eyebrow">Games played</p>
      <h2 className="big">{fmt(total.games)}</h2>
      <p className="sub">across Bullet, Blitz, Rapid and Daily</p>
    </>,

    // 3. Results
    <>
      <p className="eyebrow">Win rate</p>
      <h2 className="big">{total.winRate}%</h2>
      <div className="split">
        <div><b>{fmt(total.wins)}</b><span>Victories</span></div>
        <div><b>{fmt(total.draws)}</b><span>Draws</span></div>
        <div><b>{fmt(total.losses)}</b><span>Defeats</span></div>
      </div>
      <p className="hint">{total.drawRate}% drawn · {total.lossRate}% lost</p>
    </>,

    // 4. Mode distribution
    <>
      <p className="eyebrow">Your game-mode distribution</p>
      {top && <h2 className="mid">{LABEL[top.mode]} was your game</h2>}
      <div className="bars">
        {modes.map((m) => (
          <div key={m.mode} className={m.mode === mostPlayed ? "row top" : "row"}>
            <div className="rowhead">
              <span>{LABEL[m.mode]}</span>
              <span>{fmt(m.games)} games</span>
            </div>
            <div className="track">
              <div
                className="fill"
                style={{ width: `${total.games ? (m.games / total.games) * 100 : 0}%` }}
              />
            </div>
            <small>{m.wins}W · {m.draws}D · {m.losses}L</small>
          </div>
        ))}
      </div>
    </>,

    // 5. Ratings
    <>
      <p className="eyebrow">Ratings</p>
      <div className="ratings">
        {modes.map((m) => (
          <div key={m.mode}>
            <span>{LABEL[m.mode]}</span>
            <b>{m.currentRating ?? "—"}</b>
            <small>best {m.bestRating ?? "—"}</small>
          </div>
        ))}
      </div>
      <p className="hint">Current and best ratings are all-time, not limited to {d.periodLabel}.</p>
    </>,

    // 6. Busiest month + games per day
    <>
      <p className="eyebrow">Your busiest month</p>
      <h2 className="name">{h.mostActiveMonth !== null ? MONTHS[h.mostActiveMonth] : "—"}</h2>
      <p className="sub">
        {h.mostActiveMonth !== null ? `${fmt(h.monthly[h.mostActiveMonth])} games · ` : ""}
        {fmt(h.activeDays)} active days · {h.avgPerActiveDay} games a day
      </p>
      <div className="months">
        {h.monthly.map((g, n) => (
          <div key={n} className={n === h.mostActiveMonth ? "mcol top" : "mcol"}>
            <div className="mbar" style={{ height: `${Math.max(3, (g / maxMonth) * BAR_MAX_PX)}px` }} />
            <span>{MONTHS[n][0]}</span>
          </div>
        ))}
      </div>
      {h.busiestDay && (
        <p className="hint">
          Busiest single day: {fmtDate(h.busiestDay.date)} · {fmt(h.busiestDay.games)} games
        </p>
      )}
    </>,

    // 7. When you play
    <>
      <p className="eyebrow">When you play</p>
      <h2 className="name">{busiestTime ? busiestTime.label : "—"}</h2>
      {busiestTime && <p className="sub">{busiestTime.range} was your busiest stretch of the day</p>}
      <div className="bars" style={{ marginTop: "1.75rem" }}>
        {h.timeOfDay.map((t, n) => (
          <div key={t.label} className={n === topTimeIdx ? "row top" : "row"}>
            <div className="rowhead">
              <span>{t.label} <small className="range">{t.range}</small></span>
              <span>{fmt(t.games)} games</span>
            </div>
            <div className="track">
              <div className="fill" style={{ width: `${total.games ? (t.games / total.games) * 100 : 0}%` }} />
            </div>
          </div>
        ))}
      </div>
      <p className="hint">
        {h.mostActiveWeekday !== null
          ? `Most active day of the week: ${WEEKDAYS[h.mostActiveWeekday]} · ${fmt(h.byWeekday[h.mostActiveWeekday])} games · `
          : ""}
        times in {h.timeZone}
      </p>
    </>,

    // 8. White vs Black
    <>
      <p className="eyebrow">White vs Black</p>
      <h2 className="mid">{colorHeadline}</h2>
      <div className="split two">
        <div><b>{bw}%</b><span>White · {fmt(h.white.games)} games</span></div>
        <div><b>{bb}%</b><span>Black · {fmt(h.black.games)} games</span></div>
      </div>
      <p className="hint">Win rate by color</p>
    </>,

    // 9. Most-played time control
    <>
      <p className="eyebrow">Your most-played time control</p>
      <h2 className="name">{h.mostPlayedControl ?? "—"}</h2>
      <div className="bars" style={{ marginTop: "1.75rem" }}>
        {h.timeControls.map((c, n) => (
          <div key={c.control} className={n === 0 ? "row top" : "row"}>
            <div className="rowhead">
              <span>{c.control}</span>
              <span>{fmt(c.games)} games</span>
            </div>
            <div className="track">
              <div className="fill" style={{ width: `${total.games ? (c.games / total.games) * 100 : 0}%` }} />
            </div>
          </div>
        ))}
      </div>
    </>,
  ];

  // 10 + 11. Opening repertoire (skipped if no opening could be identified)
  if (r) {
    const most = r.ranked[0];
    const shown = r.ranked.slice(0, TOP_OPENINGS);
    const hiddenCore = r.coreSize - TOP_OPENINGS;
    bodies.push(
      <>
        <p className="eyebrow">Your opening repertoire</p>
        <h2 className="name">{r.classification ?? "Too early to say"}</h2>
        <p className="sub">{r.meaning}</p>
        <div className="split">
          <div><b>{r.classification ? `${r.loyalty}%` : "—"}</b><span>Loyalty</span></div>
          <div><b>{r.classification ? fmt(r.coreSize) : "—"}</b><span>Core openings</span></div>
          <div><b>{fmt(r.distinct)}</b><span>Explored</span></div>
        </div>
        <p className="hint">
          Loyalty = share of your {fmt(r.recognisedGames)} recognised-opening games played with your core. Labels are
          provisional.
        </p>
      </>,

      <>
        <p className="eyebrow">Your most-played opening</p>
        <h2 className="mid">{most.name}</h2>
        <div className="bars">
          {shown.map((o, n) => (
            <div key={o.name} className={r.classification && n < r.coreSize ? "row top" : "row"}>
              <div className="rowhead">
                <span>{o.name}</span>
                <span>{fmt(o.games)}</span>
              </div>
              <div className="track">
                <div className="fill" style={{ width: `${(o.games / most.games) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
        <p className="hint">
          Games per opening, both colours.
          {r.classification && r.coreSize > 0 &&
            ` Bright bars are your core${hiddenCore > 0 ? `, plus ${fmt(hiddenCore)} more not shown` : ""}.`}
          {r.classification && r.coreSize === 0 && " No opening is played enough to count as core."}
        </p>
      </>,
    );
  }

  return bodies.map((content, n) => ({ ...INTROS[n], content }));
}

export default function Story({ data }: { data: YearSummary }) {
  const slides = useMemo(() => buildSlides(data), [data]);
  const last = slides.length; // the share card comes after the result slides

  const [i, setI] = useState(0);
  const [progress, setProgress] = useState(0); // 0..1 for the current slide
  const [paused, setPaused] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const elapsed = useRef(0);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holding = useRef(false);

  const next = () => setI((n) => Math.min(n + 1, last));
  const prev = () => setI((n) => Math.max(n - 1, 0));

  // New slide: restart its timer.
  useEffect(() => {
    elapsed.current = 0;
    setProgress(0);
    setRevealed(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, [i]);

  // Progress clock. Stops while paused and resumes from where it left off.
  useEffect(() => {
    if (paused || i === last) return;
    let raf = 0;
    let prevT = performance.now();
    const tick = (now: number) => {
      elapsed.current += now - prevT;
      prevT = now;
      if (elapsed.current >= INTRO_MS) setRevealed(true);
      const p = Math.min(elapsed.current / (INTRO_MS + READ_MS), 1);
      setProgress(p);
      if (p >= 1) {
        setI((n) => Math.min(n + 1, last));
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [i, paused, last]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function onPointerDown() {
    holding.current = false;
    holdTimer.current = setTimeout(() => {
      holding.current = true;
      setPaused(true);
    }, HOLD_MS);
  }

  function onPointerEnd(e: PointerEvent<HTMLDivElement>, cancelled: boolean) {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;

    if (holding.current) {
      // Releasing a hold resumes playback; it never changes slides.
      holding.current = false;
      setPaused(false);
      return;
    }
    if (cancelled) return;

    const rect = e.currentTarget.getBoundingClientRect();
    if (e.clientX - rect.left < rect.width * LEFT_ZONE) prev();
    else next();
  }

  const slide = i < last ? slides[i] : null;

  return (
    <main className={`story ${slide?.theme ?? "walnut"}`}>
      <div className="progress">
        {Array.from({ length: last + 1 }, (_, n) => (
          <div key={n} className="seg">
            <i
              style={{
                width: `${n < i ? 100 : n === i ? (i === last ? 100 : progress * 100) : 0}%`,
              }}
            />
          </div>
        ))}
      </div>
      <p className="brand">♞ ChessWrapped</p>

      {slide ? (
        <>
          {/* One invisible layer: the screen is split by position, with no visible controls. */}
          <div
            className="tap"
            onPointerDown={onPointerDown}
            onPointerUp={(e) => onPointerEnd(e, false)}
            onPointerCancel={(e) => onPointerEnd(e, true)}
            onPointerLeave={(e) => onPointerEnd(e, true)}
            onContextMenu={(e) => e.preventDefault()}
          />
          <section key={i} className="slide" aria-live="polite">
            {revealed ? (
              <div className="reveal">{slide.content}</div>
            ) : (
              <div className="intro">
                <ChessScene name={slide.scene} duration={INTRO_MS} paused={paused} />
                <p>{slide.teaser}</p>
              </div>
            )}
          </section>
        </>
      ) : (
        <ShareCard data={data} onReplay={() => setI(0)} />
      )}
    </main>
  );
}
