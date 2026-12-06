import Link from "next/link";
import { after } from "next/server";
import Story from "@/components/Story";
import WrappedGate from "@/components/WrappedGate";
import { ChessComError } from "@/lib/chesscom";
import { recordWrapped } from "@/lib/counter";
import { resolveTimeZone } from "@/lib/stats";
import { getYearSummary } from "@/lib/wrapped";

const VALID = /^[A-Za-z0-9_-]{3,25}$/;

function Message({ title, body }: { title: string; body: string }) {
  return (
    <main className="landing">
      <h1 className="mid">{title}</h1>
      <p className="sub">{body}</p>
      <Link href="/" className="cta">Try another username</Link>
    </main>
  );
}

export default async function WrappedPage({
  params,
  searchParams,
}: {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ tz?: string; card?: string }>;
}) {
  const { username } = await params;
  const { tz, card } = await searchParams;
  const timeZone = resolveTimeZone(tz);
  const atCard = card === "1";

  if (!VALID.test(username)) {
    return <Message title="Invalid username" body="Chess.com usernames are 3–25 letters, numbers, - or _." />;
  }

  // Not awaited here: the gate shows the loader while this streams in.
  return (
    <WrappedGate key={`${username}:${timeZone}:${atCard}`} quick={atCard}>
      <Results username={username} timeZone={timeZone} atCard={atCard} />
    </WrappedGate>
  );
}

async function Results({ username, timeZone, atCard }: { username: string; timeZone: string; atCard: boolean }) {
  try {
    const data = await getYearSummary(username, timeZone);
    if (!data) {
      return <Message title="Player not found" body={`We couldn’t find “${username}” on Chess.com.`} />;
    }

    if (data.total.games === 0) {
      return <Message title="No games found" body={`No standard chess games for ${username} between January and November 2026.`} />;
    }

    // Counted only for a real, loaded wrapped, and after the response so it never slows the page.
    after(() => recordWrapped(data.username));

    return <Story data={data} startAtCard={atCard} />;
  } catch (e) {
    const limited = e instanceof ChessComError && e.status === 429;
    return (
      <Message
        title={limited ? "Too many requests" : "Something went wrong"}
        body={limited ? "Chess.com is rate limiting us. Try again in a minute." : "We couldn’t load this player’s games. Try again shortly."}
      />
    );
  }
}