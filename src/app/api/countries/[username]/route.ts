import { getCountries } from "@/lib/countries";
import { REVALIDATE_SECONDS } from "@/lib/chesscom";
import { resolveTimeZone } from "@/lib/stats";
import { getYearSummary } from "@/lib/wrapped";

export const maxDuration = 60;
const VALID = /^[A-Za-z0-9_-]{3,25}$/;

// Separate from the page so the story doesn't wait for up to 100 profile requests.
// The opponent list comes from our own summary, never from the caller.
export async function GET(request: Request, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  if (!VALID.test(username)) return Response.json({ error: "Invalid username" }, { status: 400 });
  try {
    const timeZone = resolveTimeZone(new URL(request.url).searchParams.get("tz"));
    const summary = await getYearSummary(username.toLowerCase(), timeZone);
    if (!summary) return Response.json({ error: "Player not found" }, { status: 404 });
    const sample = summary.insights.opponentSample;
    const countries = await getCountries(sample);
    // Let Vercel's edge keep a complete answer. A partial one is asked for again.
    const cache = countries.checked === sample.length ? `public, max-age=0, s-maxage=${REVALIDATE_SECONDS}` : "no-store";
    return Response.json(countries, { headers: { "Cache-Control": cache } });
  } catch {
    return Response.json({ error: "Could not read opponent profiles" }, { status: 502 });
  }
}
