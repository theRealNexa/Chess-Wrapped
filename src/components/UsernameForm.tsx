"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import ChallengeButton from "./ChallengeButton";
import { unlockAudio } from "@/lib/beat";
import { comparePath, VALID_USERNAME, viewerTimeZone } from "@/lib/username";

const input = { autoCapitalize: "none", autoCorrect: "off", spellCheck: false } as const;
const INVALID = "Enter a valid Chess.com username.";

export default function UsernameForm() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [other, setOther] = useState("");
  const [comparing, setComparing] = useState(false);
  const [error, setError] = useState("");
  const [compareError, setCompareError] = useState("");

  function review(e: FormEvent) {
    e.preventDefault();
    const u = value.trim();
    if (!VALID_USERNAME.test(u)) return setError(INVALID);
    unlockAudio(); // this click lets the beat play on the next page
    // Days and times of day are read in the player's own time zone.
    router.push(`/wrapped/${encodeURIComponent(u.toLowerCase())}?tz=${encodeURIComponent(viewerTimeZone())}`);
  }

  function compare(e: FormEvent) {
    e.preventDefault();
    const [mine, theirs] = [value.trim(), other.trim()];
    if (!VALID_USERNAME.test(mine)) return setCompareError("Enter your own username in the top box first.");
    if (!VALID_USERNAME.test(theirs)) return setCompareError("Enter their Chess.com username.");
    if (mine.toLowerCase() === theirs.toLowerCase()) return setCompareError("Pick two different players.");
    router.push(comparePath(mine, theirs));
  }

  return (
    <>
      <form onSubmit={review} className="form">
        <input
          {...input}
          value={value}
          onChange={(e) => { setValue(e.target.value); setError(""); setCompareError(""); }}
          placeholder="Chess.com username"
          aria-label="Chess.com username"
        />
        <button type="submit" className="cta">Review it →</button>
        {error && <p className="error">{error}</p>}
      </form>

      <button type="button" className="compare-toggle" aria-expanded={comparing} onClick={() => setComparing(!comparing)}>
        ⚔ Compare with someone
      </button>

      {comparing && (
        <form onSubmit={compare} className="duo">
          <div className="duo-row">
            <input
              {...input}
              autoFocus
              value={other}
              onChange={(e) => { setOther(e.target.value); setCompareError(""); }}
              placeholder="Their username"
              aria-label="Their username"
            />
            <button type="submit">Compare →</button>
          </div>
          {compareError && <p className="error">{compareError}</p>}
          {/* Keyed so an old "Link copied" message clears when your name changes */}
          <ChallengeButton key={value} username={value} label="or send them a challenge link →" className="textlink" />
        </form>
      )}
    </>
  );
}
