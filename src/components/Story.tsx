"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import Link from "next/link";
import type { YearSummary } from "@/lib/stats";

const SLIDE_MS = 7000;
const HOLD_MS = 200; // press longer than this = hold-to-pause, not a tap
const LEFT_ZONE = 0.3; // left 30% of the screen goes back, the rest goes forward
const LABEL = { bullet: "Bullet", blitz: "Blitz", rapid: "Rapid", daily: "Daily" } as const;
const fmt = (n: number) => n.toLocaleString("en-US");

function buildSlides(d: YearSummary): ReactNode[] {
  const { total, modes, mostPlayed } = d;
  const top = modes.find((m) => m.mode === mostPlayed);

  return [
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

    // 6. End
    <>
      <p className="eyebrow">That’s your year</p>
      <h2 className="mid">See you on the board.</h2>
      <Link href="/" className="cta">Check another player</Link>
    </>,
  ];
}

export default function Story({ data }: { data: YearSummary }) {
  const slides = useMemo(() => buildSlides(data), [data]);
  const last = slides.length - 1;

  const [i, setI] = useState(0);
  const [progress, setProgress] = useState(0); // 0..1 for the current slide
  const [paused, setPaused] = useState(false);

  const elapsed = useRef(0);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holding = useRef(false);

  const next = () => setI((n) => Math.min(n + 1, last));
  const prev = () => setI((n) => Math.max(n - 1, 0));

  // New slide: restart its timer.
  useEffect(() => {
    elapsed.current = 0;
    setProgress(0);
  }, [i]);

  // Progress clock. Stops while paused and resumes from where it left off.
  useEffect(() => {
    if (paused || i === last) return;
    let raf = 0;
    let prevT = performance.now();
    const tick = (now: number) => {
      elapsed.current += now - prevT;
      prevT = now;
      const p = Math.min(elapsed.current / SLIDE_MS, 1);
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

  return (
    <main className="story">
      <div className="progress">
        {slides.map((_, n) => (
          <div key={n} className="seg">
            <i
              style={{
                width: `${n < i ? 100 : n === i ? (i === last ? 100 : progress * 100) : 0}%`,
              }}
            />
          </div>
        ))}
      </div>

      {/* One invisible layer: the screen is split by position, with no visible controls. */}
      <div
        className="tap"
        onPointerDown={onPointerDown}
        onPointerUp={(e) => onPointerEnd(e, false)}
        onPointerCancel={(e) => onPointerEnd(e, true)}
        onPointerLeave={(e) => onPointerEnd(e, true)}
        onContextMenu={(e) => e.preventDefault()}
      />

      <section key={i} className="slide">
        {slides[i]}
      </section>
    </main>
  );
}