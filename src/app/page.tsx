import LandingBoard from "@/components/LandingBoard";
import RecentPlayers from "@/components/RecentPlayers";
import UsernameForm from "@/components/UsernameForm";
import WrappedCount from "@/components/WrappedCount";
import "./home.css";

// The count and the recent players refresh about once a minute.
export const revalidate = 60;

const REPO_URL = "https://github.com/theRealNexa/Chess-Wrapped";
const INSIDE = ["Streaks", "Openings", "Giant-killer win", "Playtime", "Best friend", "Share card"];

export default function Home() {
  return (
    <main className="home">
      <header className="home-bar">
        <span className="home-brand">♞ BoardReview</span>
        <span className="home-side">
          <a className="home-star" href={REPO_URL} target="_blank" rel="noopener noreferrer">★ Star on GitHub</a>
          <span className="home-year">2026</span>
        </span>
      </header>

      <section className="home-hero">
        <LandingBoard />
        <h1 className="hero">Your year in chess.</h1>
        <p className="sub">Replay your January to November on Chess.com as a story, then share the card.</p>
        <UsernameForm />
        <WrappedCount />
        <RecentPlayers />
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