export type Market = "IN" | "US";

export interface LinkRow {
  id: string;
  market: Market;
  destination_url: string;
  is_primary: boolean;
  active: boolean;
  status: string;
}

/** Choose the best active link: matching market first, primary first, non-broken first. */
export function pickLink<T extends LinkRow>(links: T[], market: Market): T | null {
  const usable = links.filter((l) => l.active && l.status !== "broken");
  const rank = (l: T) => (l.market === market ? 0 : 10) + (l.is_primary ? 0 : 1);
  return [...usable].sort((a, b) => rank(a) - rank(b))[0] ?? null;
}

/** A destination is safe only if it is https and byte-identical to an approved stored URL. */
export function isApprovedDestination(url: string, approved: string[]): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password) return false;
  return approved.includes(url);
}

export function marketFromCountry(country: string | null | undefined): Market {
  return country?.toUpperCase() === "US" ? "US" : "IN";
}
