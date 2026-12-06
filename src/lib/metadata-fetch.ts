import "server-only";
import { lookup } from "node:dns/promises";
import net from "node:net";

const RESTRICTED = /(^|\.)(amazon\.[a-z.]+|amzn\.[a-z]+|a\.co|flipkart\.com|fkrt\.[a-z]+)$/i;

export function isPrivateIp(ip: string): boolean {
  if (net.isIPv6(ip)) return ip === "::1" || ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe80");
  const [a, b] = ip.split(".").map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

export interface FetchedMeta { title?: string; description?: string; image?: string; site?: string }
export type MetaResult = { ok: true; meta: FetchedMeta; missing: string[] } | { ok: false; message: string };

const pick = (html: string, re: RegExp) => html.match(re)?.[1]?.replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').trim();
const og = (html: string, prop: string) =>
  pick(html, new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*content=["']([^"']+)["']`, "i")) ??
  pick(html, new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${prop}["']`, "i"));

/** Reads only public Open Graph metadata. Refuses Amazon/Flipkart pages (program terms) and private networks (SSRF). */
export async function fetchOpenGraph(rawUrl: string): Promise<MetaResult> {
  let u: URL;
  try { u = new URL(rawUrl); } catch { return { ok: false, message: "That is not a valid URL." }; }
  if (u.protocol !== "https:") return { ok: false, message: "Only https:// URLs are supported." };
  if (RESTRICTED.test(u.hostname)) return { ok: false, message: "Amazon and Flipkart pages are not fetched, to respect their affiliate program terms. Enter the details manually or upload your own image." };
  try {
    const addrs = await lookup(u.hostname, { all: true });
    if (addrs.some((a) => isPrivateIp(a.address))) return { ok: false, message: "That address is not allowed." };
  } catch { return { ok: false, message: "Could not resolve that host." }; }
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 8000);
    const res = await fetch(u, { signal: ctl.signal, redirect: "error", headers: { "user-agent": "LUMI-MetadataReader/1.0", accept: "text/html" } });
    clearTimeout(t);
    if (!res.ok) return { ok: false, message: `The site responded with HTTP ${res.status}. Nothing was retrieved.` };
    const html = (await res.text()).slice(0, 400_000);
    const meta: FetchedMeta = { title: og(html, "og:title") ?? pick(html, /<title[^>]*>([^<]+)<\/title>/i), description: og(html, "og:description") ?? og(html, "description"), image: og(html, "og:image"), site: og(html, "og:site_name") };
    const missing = (["title", "description", "image"] as const).filter((k) => !meta[k]);
    return { ok: true, meta, missing };
  } catch (e) { return { ok: false, message: (e as Error).name === "AbortError" ? "The site took too long to respond." : "Could not retrieve that page (it may block automated readers)." }; }
}
