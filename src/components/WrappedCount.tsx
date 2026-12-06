import { stableCache } from "@/lib/cache";
import { readWrappedCount } from "@/lib/counter";

// Read at most once a minute, however many people open the landing page.
const cachedCount = stableCache("wrapped-count-v1", readWrappedCount, 60);

/** "N players have reviewed their year". Renders nothing until there is a count to show. */
export default async function WrappedCount() {
  const count = await cachedCount();
  if (!count) return null;
  return (
    <p className="hint">
      {count.toLocaleString("en-US")} {count === 1 ? "player has" : "players have"} reviewed their year
    </p>
  );
}