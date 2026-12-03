// Server only: counts the countries on a sample of opponents' public profiles.
import { unstable_cache } from "next/cache";
import { getProfile, REVALIDATE_SECONDS } from "./chesscom";

export interface Countries {
  top: { name: string; players: number }[];
  total: number; // distinct countries
  located: number; // profiles with a country
  checked: number; // profiles read
}

const TIME_BUDGET_MS = 25_000;
// Chess.com codes that are not ISO countries
const EXTRA: Record<string, string> = { XE: "England", XS: "Scotland", XW: "Wales", XB: "Basque Country", XC: "Catalonia" };

const getCountryCode = unstable_cache(
  async (username: string) => (await getProfile(username))?.country?.split("/").pop() ?? null,
  ["profile-country"],
  { revalidate: REVALIDATE_SECONDS }
);

function countryName(code: string) {
  if (EXTRA[code]) return EXTRA[code];
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** Profiles are read one at a time, as Chess.com asks, until done or out of time. */
export async function getCountries(usernames: string[]): Promise<Countries> {
  const deadline = Date.now() + TIME_BUDGET_MS;
  const counts = new Map<string, number>();
  let checked = 0;
  let located = 0;
  let failures = 0;

  for (const username of usernames) {
    if (Date.now() > deadline || failures >= 3) break;
    try {
      const code = await getCountryCode(username);
      failures = 0;
      checked++;
      if (!code || code === "XX") continue; // XX = "International"
      located++;
      counts.set(code, (counts.get(code) ?? 0) + 1);
    } catch {
      failures++;
    }
  }
  if (!checked && usernames.length) throw new Error("No opponent profiles could be read");

  const top = [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([code, players]) => ({ name: countryName(code), players }));
  return { top, total: counts.size, located, checked };
}
