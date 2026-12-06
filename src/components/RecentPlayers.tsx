import { stableCache } from "@/lib/cache";
import { readRecentPlayers } from "@/lib/counter";

// Read at most once a minute, however many people open the landing page.
const cachedRecent = stableCache("recent-players-v1", readRecentPlayers, 60);

// Enough names per half that the loop has no gap on a wide screen, even with few players.
const MIN_ITEMS = 12;

/** A scrolling strip of the last ten players to review their year. Renders nothing until there are some. */
export default async function RecentPlayers() {
  const names = await cachedRecent();
  if (!names.length) return null;

  const group = Array.from({ length: Math.ceil(MIN_ITEMS / names.length) }, () => names).flat();
  return (
    <section className="recent" aria-label="Recently reviewed players">
      <p className="recent-label">Just reviewed</p>
      {/* Two identical halves: the track slides one half left, then starts over unseen. */}
      <div className="recent-track" style={{ animationDuration: `${Math.max(20, group.length * 3)}s` }}>
        {[false, true].map((copy) => (
          <div key={String(copy)} className="recent-group" aria-hidden={copy || undefined}>
            {group.map((name, i) => (
              <span key={i}>@{name}</span>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}