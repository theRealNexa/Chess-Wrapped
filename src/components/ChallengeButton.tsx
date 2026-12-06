"use client";

import { useState } from "react";
import { VALID_USERNAME } from "@/lib/username";

/** Shares (or copies) a link that asks someone to compare their year with `username`. */
export default function ChallengeButton({ username, label = "Challenge a friend", className }: { username: string; label?: string; className?: string }) {
  const [status, setStatus] = useState("");
  const [link, setLink] = useState("");

  async function send() {
    const name = username.trim().toLowerCase();
    if (!VALID_USERNAME.test(name)) return setStatus("Enter your username first");
    const url = `${window.location.origin}/challenge/${name}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "ChessReviewed challenge", text: `Compare your chess year with @${name}`, url });
        return setStatus("");
      }
      await navigator.clipboard.writeText(url);
      setStatus("Link copied");
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setLink(url); // sharing and copying are both unavailable: show it to copy by hand
      setStatus("");
    }
  }

  return (
    <>
      <button type="button" className={className} onClick={send}>
        {status || label}
      </button>
      {link && <span className="challenge-link">{link}</span>}
    </>
  );
}