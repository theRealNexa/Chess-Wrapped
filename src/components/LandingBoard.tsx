"use client";

import { useEffect, useState } from "react";
import ChessScene, { type SceneName } from "./ChessScene";

const SCENES: SceneName[] = ["knight", "rook", "promotion", "queen", "mate"];
const MOVE_MS = 2200;
const PAUSE_MS = 700;

/** The story's chess moves, played one after another. Stays still if motion is reduced. */
export default function LandingBoard() {
  const [turn, setTurn] = useState(0);
  const [still, setStill] = useState(true);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setStill(false);
    const timer = setInterval(() => setTurn((t) => t + 1), MOVE_MS + PAUSE_MS);
    return () => clearInterval(timer);
  }, []);

  const name = SCENES[turn % SCENES.length];
  // The key restarts the moves; `still` freezes them on the first frame
  return <ChessScene key={`${turn}-${still}`} name={name} duration={MOVE_MS} paused={still} />;
}
