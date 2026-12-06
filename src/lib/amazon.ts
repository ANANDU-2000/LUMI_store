export const AMAZON_IN_STORE_ID = "lumifinds084-21";

const ASIN_PATH_RE = /\/(?:dp|gp\/product|gp\/aw\/d|exec\/obidos\/ASIN)\/([A-Z0-9]{10})(?:[/?#]|$)/i;
const RAW_ASIN_RE = /^[A-Z0-9]{10}$/i;

/** Extract a 10-character Amazon ASIN from a product URL or raw ASIN string. */
export function extractAsin(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (RAW_ASIN_RE.test(trimmed)) return trimmed.toUpperCase();
  const match = trimmed.match(ASIN_PATH_RE);
  return match ? match[1].toUpperCase() : null;
}

/**
 * Build a clean, tagged Amazon affiliate URL for India (`amazon.in`) or US (`amazon.com`).
 * Accepts either an ASIN or an existing Amazon product URL. Returns null for invalid input.
 */
export function buildAmazonAffiliateUrl(
  input: string,
  tag: string = AMAZON_IN_STORE_ID,
  market: "IN" | "US" = "IN",
): string | null {
  const cleanTag = tag.trim();
  if (!cleanTag) return null;

  const domain = market === "US" ? "www.amazon.com" : "www.amazon.in";
  const asin = extractAsin(input);
  if (asin) {
    return `https://${domain}/dp/${asin}?tag=${encodeURIComponent(cleanTag)}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(input.trim());
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:") return null;
  const host = parsed.hostname.toLowerCase();
  const isAmazonHost = host === "amazon.in" || host.endsWith(".amazon.in") || host === "amazon.com" || host.endsWith(".amazon.com");
  if (!isAmazonHost) return null;

  parsed.searchParams.set("tag", cleanTag);
  return parsed.toString();
}
