import Link from "next/link";
import ChallengeButton from "@/components/ChallengeButton";
import CompareCard from "@/components/CompareCard";
import { ChessComError } from "@/lib/chesscom";
import { compareRows } from "@/lib/compare";
import { resolveTimeZone, type YearSummary } from "@/lib/stats";
import { VALID_USERNAME } from "@/lib/username";
import { getYearSummary } from "@/lib/wrapped";
import "./compare.css";

export const maxDuration = 60;

function Message({ title, body }: { title: string; body: string }) {
  return (
    <main className="landing">
      <h1 className="mid">{title}</h1>
      <p className="sub">{body}</p>
      <Link href="/" className="cta">Back to start</Link>
    </main>
  );
}

export default async function ComparePage({
  params,
  searchParams,
}: {
  params: Promise<{ a: string; b: string }>;
  searchParams: Promise<{ tz?: string }>;
}) {
  const names = Object.values(await params).map((n) => n.toLowerCase());
  const timeZone = resolveTimeZone((await searchParams).tz);
  if (!names.every((n) => VALID_USERNAME.test(n))) {
    return <Message title="Invalid username" body="Chess.com usernames are 3–25 letters, numbers, - or _." />;
  }

  const players: YearSummary[] = [];
  try {
    // One player at a time: Chess.com asks clients not to send parallel requests.
    for (const name of names) {
      const summary = await getYearSummary(name, timeZone);
      if (!summary) return <Message title="Player not found" body={`We couldn’t find “${name}” on Chess.com.`} />;
      if (!summary.total.games) {
        return <Message title="Nothing to compare" body={`${name} has no standard games between January and November 2026.`} />;
      }
      players.push(summary);
    }
  } catch (e) {
    const limited = e instanceof ChessComError && e.status === 429;
    return (
      <Message
        title={limited ? "Too many requests" : "Something went wrong"}
        body="We couldn’t load both players. Try again in a minute."
      />
    );
  }

  const [a, b] = players;
  const rows = compareRows(a, b);
  const wins = (side: 0 | 1) => rows.filter((r) => r.lead === side).length;
  const score: [number, number] = [wins(0), wins(1)];
  const verdict = score[0] === score[1] ? "Dead level." : `@${score[0] > score[1] ? a.username : b.username} takes it.`;

  return (
    <main className="compare">
      <p className="eyebrow">Head to head · Jan–Nov 2026</p>
      <header className="versus-head">
        <div><b>@{a.username}</b><span>{score[0]}</span></div>
        <i>vs</i>
        <div><b>@{b.username}</b><span>{score[1]}</span></div>
      </header>
      <p className="verdict">{verdict}</p>
      <a href="#card" className="card-jump">Get the card ↓</a>

      <table>
        <thead className="sr">
          <tr><th>@{a.username}</th><th>Stat</th><th>@{b.username}</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <td className={r.lead === 0 ? "ahead" : undefined}>{r.values[0]}</td>
              <th scope="row">{r.label}</th>
              <td className={r.lead === 1 ? "ahead" : undefined}>{r.values[1]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="hint">The score counts highlighted stats. Ratings are current ones, not period figures.</p>

      <CompareCard
        names={[a.username, b.username]}
        score={score}
        rows={rows}
        path={`/compare/${names[0]}/${names[1]}?tz=${encodeURIComponent(timeZone)}`}
      />

      <div className="compare-actions">
        <p className="eyebrow">Send a challenge link as</p>
        <div>
          {players.map((p) => (
            <ChallengeButton key={p.username} username={p.username} label={`@${p.username}`} className="cta" />
          ))}
        </div>
        <Link href="/">New comparison</Link>
      </div>
    </main>
  );
}
