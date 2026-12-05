"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import ChallengeButton from "./ChallengeButton";
import { CARD_H, CARD_STYLES, CARD_THEMES, CARD_W, drawCard, loadCardFonts, type CardStyle } from "@/lib/cards";
import type { YearSummary } from "@/lib/stats";

export default function ShareCard({ data, onReplay }: { data: YearSummary; onReplay: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [style, setStyle] = useState<CardStyle>("Board");
  const [theme, setTheme] = useState(0);
  const [file, setFile] = useState<File | null>(null);

  // The file is prepared ahead of time: share() must run directly from the tap.
  useEffect(() => {
    let stale = false;
    setFile(null);
    loadCardFonts()
      .catch(() => {}) // fall back to system fonts
      .then(() => {
        const el = canvas.current;
        const ctx = el?.getContext("2d");
        if (stale || !el || !ctx) return;
        drawCard(ctx, data, style, CARD_THEMES[theme]);
        el.toBlob((blob) => {
          if (blob && !stale) setFile(new File([blob], `chesswrapped-${data.username}-2026.png`, { type: "image/png" }));
        }, "image/png");
      });
    return () => {
      stale = true;
    };
  }, [data, style, theme]);

  function save() {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function share() {
    if (!file) return;
    if (!navigator.canShare?.({ files: [file] })) return save();
    try {
      await navigator.share({ files: [file], title: "My chess year" });
    } catch (e) {
      if ((e as Error).name !== "AbortError") save();
    }
  }

  return (
    <div className="share">
      <canvas ref={canvas} width={CARD_W} height={CARD_H} role="img" aria-label={`Share card for ${data.username}, ${style} style`} />
      <div className="picker">
        {CARD_STYLES.map((s) => (
          <button key={s} type="button" aria-pressed={s === style} onClick={() => setStyle(s)}>
            {s}
          </button>
        ))}
      </div>
      <div className="picker">
        {CARD_THEMES.map((t, i) => (
          <button
            key={t.name}
            type="button"
            className="swatch"
            style={{ background: t.bg, borderColor: t.accent }}
            aria-label={`${t.name} colours`}
            aria-pressed={i === theme}
            onClick={() => setTheme(i)}
          />
        ))}
      </div>
      <div className="actions">
        <button type="button" className="cta" onClick={share} disabled={!file}>Share</button>
        <button type="button" className="cta ghost" onClick={save} disabled={!file}>Save image</button>
      </div>
      <ChallengeButton username={data.username} label="⚔ Challenge a friend" className="challenge" />
      <div className="links">
        <button type="button" onClick={onReplay}>↺ Replay</button>
        <Link href="/">Another player →</Link>
      </div>
    </div>
  );
}
