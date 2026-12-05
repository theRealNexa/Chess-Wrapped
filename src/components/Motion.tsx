"use client";

import { useEffect, useState, type CSSProperties } from "react";
import "./story-motion.css";

/** Entry delay in ms, read by the .pop classes in story-motion.css. */
export const delay = (ms: number) => ({ "--d": ms }) as CSSProperties;

/** Counts up from 0 to `value` when it mounts. Shows the final value straight away if motion is reduced. */
export function CountUp({
  value,
  delay: wait = 0,
  duration = 1100,
  decimals = 0,
}: {
  value: number;
  delay?: number;
  duration?: number;
  decimals?: number;
}) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(value);
      return;
    }
    let frame = 0;
    let startedAt = 0;
    const timer = setTimeout(() => {
      const tick = (now: number) => {
        if (!startedAt) startedAt = now;
        const progress = Math.min((now - startedAt) / duration, 1);
        setShown(value * (1 - Math.pow(1 - progress, 3))); // ease out
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, wait);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [value, wait, duration]);

  return (
    <>
      {shown.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
    </>
  );
}