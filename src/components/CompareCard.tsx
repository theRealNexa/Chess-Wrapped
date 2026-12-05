"use client";

import { useEffect, useRef, useState } from "react";
import { CARD_H, CARD_THEMES, CARD_W, loadCardFonts } from "@/lib/cards";
import { drawCompareCard } from "@/lib/compare-card";
import type { CompareRow } from "@/lib/compare";

export default function CompareCard({ names, score, rows }: { names: [string, string]; score: [number, number]; rows: CompareRow[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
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
        drawCompareCard(ctx, names, score, rows, CARD_THEMES[theme]);
        el.toBlob((blob) => {
          if (blob && !stale) setFile(new File([blob], `chesswrapped-${names[0]}-vs-${names[1]}.png`, { type: "image/png" }));
        }, "image/png");
      });
    return () => {
      stale = true;
    };
  }, [names, score, rows, theme]);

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
      await navigator.share({ files: [file], title: `@${names[0]} vs @${names[1]}` });
    } catch (e) {
      if ((e as Error).name !== "AbortError") save();
    }
  }

  return (
    <section id="card" className="compare-card" aria-label="Comparison card">
      <canvas ref={canvas} width={CARD_W} height={CARD_H} role="img" aria-label={`Comparison card: ${names[0]} against ${names[1]}`} />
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
        <button type="button" className="cta" onClick={share} disabled={!file}>Share card</button>
        <button type="button" className="cta ghost" onClick={save} disabled={!file}>Save image</button>
      </div>
    </section>
  );
}
