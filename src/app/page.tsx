import CompareForm from "@/components/CompareForm";
import LandingBoard from "@/components/LandingBoard";
import UsernameForm from "@/components/UsernameForm";
import "./home.css";

const INSIDE = ["Streaks", "Openings", "Giant-killer win", "Playtime", "Best friend", "Playing style", "Share card"];

export default function Home() {
  return (
    <main className="home">
      <header className="home-bar">
        <span className="home-brand">♞ ChessWrapped</span>
        <span className="home-year">2026</span>
      </header>

      <section className="home-hero">
        <LandingBoard />
        <h1 className="hero">Your year in chess.</h1>
        <p className="sub">Replay your January to November on Chess.com as a story, then share the card.</p>
        <UsernameForm />
      </section>

      <section aria-labelledby="duel">
        <h2 id="duel" className="eyebrow">Head to head</h2>
        <CompareForm />
      </section>

      <ul className="chips" aria-label="What’s inside">
        {INSIDE.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <footer className="home-foot">
        Standard Bullet, Blitz, Rapid and Daily · public Chess.com data · not affiliated with Chess.com
      </footer>
    </main>
  );
}
