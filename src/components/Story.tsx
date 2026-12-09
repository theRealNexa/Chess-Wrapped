"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import ChessScene from "./ChessScene";
import ShareCard from "./ShareCard";
import { buildSlides, type CountriesState } from "./slides";
import type { YearSummary } from "@/lib/stats";
import "./story-habits.css";

const INTRO_MS = 1800; // chess move before the result lands
const READ_MS = 5500;
const HOLD_MS = 200; // press longer than this = hold-to-pause, not a tap
const LEFT_ZONE = 0.3; // left 30% of the screen goes back, the rest goes forward

/** Opponent countries need many requests, so they load while the story plays. */
function useCountries(username: string, timeZone: string) {
  const [countries, setCountries] = useState<CountriesState>("loading");
  useEffect(() => {
    const abort = new AbortController();
    setCountries("loading");
    fetch(`/api/countries/${encodeURIComponent(username)}?tz=${encodeURIComponent(timeZone)}`, { signal: abort.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then(setCountries)
      .catch(() => {
        if (!abort.signal.aborted) setCountries("error");
      });
    return () => abort.abort();
  }, [username, timeZone]);
  return countries;
}

/** `startAtCard`: opened from a shared card link, so skip straight to the card. */
export default function Story({ data, startAtCard = false }: { data: YearSummary; startAtCard?: boolean }) {
  const countries = useCountries(data.username, data.habits.timeZone);
  const slides = useMemo(() => buildSlides(data, countries), [data, countries]);
  const last = slides.length; // the share card comes after the result slides

  const [i, setI] = useState(startAtCard ? last : 0);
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
      <p className="brand">♞ BoardReviewed</p>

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
        <ShareCard data={data} countries={countries} onReplay={() => setI(0)} shared={startAtCard} />
      )}
    </main>
  );
}