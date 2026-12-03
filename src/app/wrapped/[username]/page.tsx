import Link from "next/link";
import Story from "@/components/Story";
import { ChessComError, getPeriodGames, getStats } from "@/lib/chesscom";
import { resolveTimeZone, summarize } from "@/lib/stats";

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
  searchParams: Promise<{ tz?: string }>;
}) {
  const { username } = await params;
  const { tz } = await searchParams;
  const timeZone = resolveTimeZone(tz);

  if (!VALID.test(username)) {
    return <Message title="Invalid username" body="Chess.com usernames are 3–25 letters, numbers, - or _." />;
  }

  try {
    const stats = await getStats(username);
    if (!stats) {
      return <Message title="Player not found" body={`We couldn’t find “${username}” on Chess.com.`} />;
    }

    const games = await getPeriodGames(username);
    const data = summarize(username, games, stats, timeZone);

    if (data.total.games === 0) {
      return <Message title="No games found" body={`No standard chess games for ${username} between January and November 2026.`} />;
    }

    return <Story data={data} />;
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