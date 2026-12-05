"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { comparePath, VALID_USERNAME } from "@/lib/username";

export default function AcceptForm({ challenger }: { challenger: string }) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const name = value.trim();
    if (!VALID_USERNAME.test(name)) return setError("Enter a valid Chess.com username.");
    if (name.toLowerCase() === challenger) return setError("That’s the challenger. Enter your own username.");
    router.push(comparePath(challenger, name));
  }

  return (
    <form onSubmit={onSubmit} className="form">
      <input
        value={value}
        onChange={(e) => { setValue(e.target.value); setError(""); }}
        placeholder="Your Chess.com username"
        aria-label="Your Chess.com username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
      />
      <button type="submit" className="cta">Accept the challenge</button>
      {error && <p className="error">{error}</p>}
    </form>
  );
}
