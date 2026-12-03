"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { unlockAudio } from "@/lib/beat";

const VALID = /^[A-Za-z0-9_-]{3,25}$/;

export default function UsernameForm() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const u = value.trim();
    if (!VALID.test(u)) {
      setError("Enter a valid Chess.com username.");
      return;
    }
    unlockAudio(); // this click lets the beat play on the next page
    // Days and times of day are read in the player's own time zone.
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    router.push(`/wrapped/${encodeURIComponent(u.toLowerCase())}?tz=${encodeURIComponent(tz)}`);
  }

  return (
    <form onSubmit={onSubmit} className="form">
      <input
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setError("");
        }}
        placeholder="Chess.com username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        aria-label="Chess.com username"
      />
      <button type="submit" className="cta">Get my wrapped</button>
      {error && <p className="error">{error}</p>}
    </form>
  );
}