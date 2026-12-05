// Safe to import in the browser: no server code here.

export interface Countries {
  top: { name: string; players: number }[];
  total: number; // distinct countries
  located: number; // profiles with a country
  checked: number; // profiles read
}

export type CountriesState = Countries | "loading" | "error";

/** Fewest opponents with a located profile before a country is named. */
export const MIN_LOCATED = 10;
