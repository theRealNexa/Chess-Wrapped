import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AcceptForm from "@/components/AcceptForm";
import { VALID_USERNAME } from "@/lib/username";

type Props = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  return { title: "You’ve been challenged · BoardReviewed", description: `Compare your chess year with @${username.toLowerCase()}.` };
}

export default async function ChallengePage({ params }: Props) {
  const username = (await params).username.toLowerCase();
  if (!VALID_USERNAME.test(username)) notFound();

  return (
    <main className="landing">
      <p className="eyebrow">You’ve been challenged</p>
      <h1 className="hero">@{username} wants to compare years.</h1>
      <p className="sub">Games, streaks, upsets and more, January to November 2026.</p>
      <AcceptForm challenger={username} />
      <p className="hint"><Link href="/" style={{ color: "inherit" }}>Just review your own board</Link></p>
    </main>
  );
}