import "./loader.css";

export default function ChessLoader({ slow = false }: { slow?: boolean }) {
  return (
    <main className="landing loader" aria-busy="true">
      <div className="board" aria-hidden="true">
        {Array.from({ length: 25 }, (_, i) => (
          <i key={i} />
        ))}
        {/* U+FE0E keeps the knight as text, not an emoji */}
        <span className="knight">{"♞︎"}</span>
      </div>
      <h1 className="mid" role="status">
        {slow ? "Still fetching your games…" : "Rewinding the clock…"}
      </h1>
      <p className="sub">{slow ? "Busy years take a little longer." : "Setting up the board."}</p>
    </main>
  );
}
