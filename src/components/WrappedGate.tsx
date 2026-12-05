"use client";

import { Suspense, useEffect, useState, type ReactNode } from "react";
import ChessLoader from "./ChessLoader";
import { startBeat, stopBeat, unlockAudio } from "@/lib/beat";

const MIN_LOADING_MS = 5000;

/**
 * Shows the loader for at least 5 seconds, and for longer if the results aren't ready.
 * The results are not mounted before then, so the story starts at slide 1.
 * Also owns the background beat.
 */
export default function WrappedGate({ children, quick = false }: { children: ReactNode; quick?: boolean }) {
  // `quick` (a shared card link): no minimum wait, and sound stays off until asked for
  const [minDone, setMinDone] = useState(quick);
  const [soundOn, setSoundOn] = useState(!quick);

  useEffect(() => {
    const timer = setTimeout(() => setMinDone(true), MIN_LOADING_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!soundOn) return;
    startBeat();
    // If the page was opened directly, sound starts on the first tap or key press.
    window.addEventListener("pointerup", unlockAudio);
    window.addEventListener("keydown", unlockAudio);
    return () => {
      window.removeEventListener("pointerup", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
      stopBeat();
    };
  }, [soundOn]);

  return (
    <>
      {minDone ? <Suspense fallback={<ChessLoader slow />}>{children}</Suspense> : <ChessLoader />}
      <button type="button" className="sound" aria-pressed={soundOn} onClick={() => setSoundOn((on) => !on)}>
        {soundOn ? "Sound on" : "Sound off"}
      </button>
    </>
  );
}
