"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import type { YearSummary } from "@/lib/stats";

const SLIDE_MS = 7000;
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
      <p className="hint">Tap to continue</p>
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
      <p className="hint">{total.drawRate}% drawn \u00b7 {total.lossRate}% lost</p>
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
            <small>{m.wins}W \u00b7 {m.draws}D \u00b7 {m.losses}L</small>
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
            <b>{m.currentRating ?? "\u2014"}</b>
            <small>best {m.bestRating ?? "\u2014"}</small>
          </div>
        ))}
      </div>
      <p className="hint">Current and best ratings are all-time, not limited to {d.periodLabel}.</p>
    </>,

    // 6. End
    <>
      <p className="eyebrow">That\u2019s your year</p>
      <h2 className="mid">See you on the board.</h2>
      <Link href="/" className="cta">Check another player</Link>
    </>,
  ];
}

export default function Story({ data }: { data: YearSummary }) {
  const slides = buildSlides(data);
  const last = slides.length - 1;
  const [i, setI] = useState(0);

  const next = () => setI((n) => Math.min(n + 1, last));
  const prev = () => setI((n) => Math.max(n - 1, 0));

  useEffect(() => {
    if (i === last) return;
    const t = setTimeout(next, SLIDE_MS);
    return () => clearTimeout(t);
  }, [i, last]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <main className="story">
      <div className="progress">
        {slides.map((_, n) => (
          <div key={n} className={n < i ? "seg done" : n === i ? "seg active" : "seg"}>
            <i style={n === i && i !== last ? { animationDuration: `${SLIDE_MS}ms` } : undefined} />
          </div>
        ))}
      </div>

      <button aria-label="Previous" className="zone left" onClick={prev} />
      <button aria-label="Next" className="zone right" onClick={next} />

      <section key={i} className="slide">
        {slides[i]}
      </section>
    </main>
  );
}