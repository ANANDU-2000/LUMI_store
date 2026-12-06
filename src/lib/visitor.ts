import "server-only";
import { createHash } from "node:crypto";
import { marketFromCountry, type Market } from "@/lib/redirect";

export function visitorInfo(req: Request): { hash: string; market: Market; country: string | null } {
  const h = req.headers;
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim();
  const ua = h.get("user-agent") ?? "";
  const day = new Date().toISOString().slice(0, 10);
  // Daily-rotating salted hash: counts unique visitors per day without storing IP or enabling cross-day tracking.
  const salt = process.env.SUPABASE_SERVICE_ROLE_KEY?.slice(0, 16) ?? "lumi";
  const hash = createHash("sha256").update(`${salt}|${day}|${ip}|${ua}`).digest("hex").slice(0, 32);
  const country = h.get("x-vercel-ip-country");
  return { hash, market: marketFromCountry(country), country };
}

const buckets = new Map<string, { n: number; t: number }>();
/** Small in-memory limiter (per instance). Good enough to blunt abuse; the DB is the source of truth. */
export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || now - b.t > windowMs) { buckets.set(key, { n: 1, t: now }); return true; }
  b.n += 1;
  return b.n <= max;
}
