"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import ChallengeButton from "./ChallengeButton";
import { comparePath, VALID_USERNAME } from "@/lib/username";

const input = { autoCapitalize: "none", autoCorrect: "off", spellCheck: false } as const;

export default function CompareForm() {
  const router = useRouter();
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [error, setError] = useState("");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const [x, y] = [a.trim(), b.trim()];
    if (!VALID_USERNAME.test(x) || !VALID_USERNAME.test(y)) return setError("Enter two Chess.com usernames.");
    if (x.toLowerCase() === y.toLowerCase()) return setError("Pick two different players.");
    router.push(comparePath(x, y));
  }

  return (
    <form onSubmit={onSubmit} className="duo">
      <div className="duo-row">
        <input {...input} value={a} placeholder="you" aria-label="Your username" onChange={(e) => { setA(e.target.value); setError(""); }} />
        <span>vs</span>
        <input {...input} value={b} placeholder="them" aria-label="Their username" onChange={(e) => { setB(e.target.value); setError(""); }} />
        <button type="submit">Compare</button>
      </div>
      {error && <p className="error">{error}</p>}
      {/* Keyed so an old "Link copied" message clears when the name changes */}
      <ChallengeButton key={a} username={a} label="or send them a challenge link →" className="textlink" />
    </form>
  );
}
