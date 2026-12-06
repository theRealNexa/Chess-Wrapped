import LandingBoard from "@/components/LandingBoard";
import RecentPlayers from "@/components/RecentPlayers";
import UsernameForm from "@/components/UsernameForm";
import WrappedCount from "@/components/WrappedCount";
import "./home.css";

// The count and the recent players refresh about once a minute.
export const revalidate = 60;

const GITHUB_USER = "theRealNexa";
const REPO_URL = "https://github.com/theRealNexa/Chess-Wrapped";
const LINKEDIN_URL = "https://www.linkedin.com/in/kasali-damilola/";
// Set this to the full profile address (https://x.com/yourhandle); while it is empty, the X icon is hidden.
const X_URL = "https://x.com/iamdammyyy";

const INSIDE = ["Streaks", "Openings", "Giant-killer win", "Playtime", "Best friend", "Share card"];
const IDEAS = ["Roast-style personality slides", "A live leaderboard", "An optional Stockfish chapter", "New share card designs"];

// Simple Icons paths (24x24), drawn in the surrounding text colour.
const X_PATH =
  "M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z";
const LINKEDIN_PATH =
  "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z";

function Icon({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" focusable="false">
      <path d={path} />
    </svg>
  );
}

export default function Home() {
  return (
    <main className="home">
      <header className="home-bar">
        <span className="home-brand">♞ ChessReviewed</span>
        <span className="home-side">
          <a className="home-star" href={REPO_URL} target="_blank" rel="noopener noreferrer">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="home-avatar" src={`https://github.com/${GITHUB_USER}.png?size=64`} width={22} height={22} alt="" />
            Star on GitHub
          </a>
          {X_URL && (
            <a className="home-icon" href={X_URL} target="_blank" rel="noopener noreferrer" aria-label="Follow on X">
              <Icon path={X_PATH} />
            </a>
          )}
          <a className="home-icon" href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer" aria-label="Connect on LinkedIn">
            <Icon path={LINKEDIN_PATH} />
          </a>
        </span>
      </header>

      <section className="home-hero">
        <LandingBoard />
        <h1 className="hero">Your year in chess.</h1>
        <p className="sub">Rewind your January to November on Chess.com as a story, then share the card.</p>
        <UsernameForm />
        <WrappedCount />
        <RecentPlayers />
      </section>

      <ul className="chips" aria-label="What’s inside">
        {INSIDE.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <section className="home-section" aria-labelledby="what-is">
        <h2 id="what-is" className="home-h2">What is ChessReviewed?</h2>
        <p className="home-p">
          Type your Chess.com username and ChessReviewed rewinds your year: how much you played, your streaks, your
          best win, your favourite openings, the opponent you met most and where your opponents are from. It ends on a
          card you can share.
        </p>
        <p className="home-p">
          You can also compare your year with a friend, or send them a challenge link. There is nothing to sign in to.
          It reads only public Chess.com data, covers standard Bullet, Blitz, Rapid and Daily games from January to
          November 2026, and is not affiliated with Chess.com.
        </p>
      </section>

      <section className="home-section" aria-labelledby="contribute">
        <h2 id="contribute" className="home-h2">Contributions are open</h2>
        <p className="home-p">
          ChessReviewed is open source and free to run. Fixes, ideas and bug reports are welcome. Open an issue or send
          a pull request on GitHub. Things waiting for someone:
        </p>
        <ul className="home-list">
          {IDEAS.map((idea) => (
            <li key={idea}>{idea}</li>
          ))}
        </ul>
        <p className="home-p">Built by Kasali Damilola.</p>
        <div className="home-links">
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer">GitHub</a>
          {X_URL && (
            <a href={X_URL} target="_blank" rel="noopener noreferrer">X</a>
          )}
          <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">LinkedIn</a>
        </div>
      </section>

      <footer className="home-foot">
        Standard Bullet, Blitz, Rapid and Daily · public Chess.com data · not affiliated with Chess.com
      </footer>
    </main>
  );
}
