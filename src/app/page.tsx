import LandingBoard from "@/components/LandingBoard";
import UsernameForm from "@/components/UsernameForm";
import "./home.css";

// Questions the story answers. No sample numbers, so nothing reads as real data.
const CHAPTERS = [
  { theme: "felt", piece: "♜", title: "Your year", question: "How many games, and how many hours?" },
  { theme: "plum", piece: "♛", title: "Streaks", question: "How long did you keep showing up?" },
  { theme: "ivory", piece: "♝", title: "Openings", question: "Loyal, or always experimenting?" },
  { theme: "ink", piece: "♚", title: "Big moments", question: "Who was your David and Goliath game?" },
  { theme: "walnut", piece: "♞", title: "Rivals", question: "Which name kept coming back?" },
  { theme: "felt", piece: "♟", title: "Style", question: "Do you strike first, or wait?" },
];

const STEPS = [
  ["Enter your username", "No sign-in and no password."],
  ["Watch your story", "Tap to move on, hold to pause."],
  ["Share your card", "Pick a style, then save or send it."],
];

export default function Home() {
  return (
    <main className="home">
      <header className="home-bar">
        <span className="home-brand">♞ ChessWrapped</span>
        <span>2026</span>
      </header>

      <section className="home-hero">
        <LandingBoard />
        <p className="eyebrow">January — November 2026</p>
        <h1 className="hero">Your chess year, one move at a time.</h1>
        <p className="sub">Turn your Chess.com games into a story about how you really played.</p>
        <UsernameForm />
        <p className="hint">Standard chess only: Bullet, Blitz, Rapid and Daily.</p>
      </section>

      <section aria-labelledby="inside">
        <h2 id="inside" className="eyebrow">What you’ll find out</h2>
        <ul className="chapters">
          {CHAPTERS.map((c) => (
            <li key={c.title} className={`chapter ${c.theme}`}>
              <span className="chapter-piece" aria-hidden="true">{c.piece}</span>
              <h3>{c.title}</h3>
              <p>{c.question}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how">
        <h2 id="how" className="eyebrow">How it works</h2>
        <ol className="steps">
          {STEPS.map(([title, text]) => (
            <li key={title}>
              <b>{title}</b>
              <span>{text}</span>
            </li>
          ))}
        </ol>
      </section>

      <footer className="home-foot">
        Built from public Chess.com game data. Not affiliated with Chess.com.
      </footer>
    </main>
  );
}
