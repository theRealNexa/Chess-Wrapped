import UsernameForm from "@/components/UsernameForm";

export default function Home() {
  return (
    <main className="landing">
      <p className="eyebrow">January \u2014 November 2026</p>
      <h1 className="hero">Chess Wrapped</h1>
      <p className="sub">
        Your chess year in a story. Enter your Chess.com username to see your games, results and ratings.
      </p>
      <UsernameForm />
      <p className="hint">Standard chess only: Bullet, Blitz, Rapid and Daily.</p>
    </main>
  );
}