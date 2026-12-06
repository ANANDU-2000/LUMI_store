import "server-only";
import { createHash } from "node:crypto";
import { adminClient } from "@/lib/supabase/admin";

export const CONTENT_KINDS = {
  description: "a product description (80-140 words)",
  summary: "a one-sentence product summary under 160 characters",
  seo_title: "an SEO title under 60 characters",
  seo_description: "an SEO meta description under 155 characters",
  benefits: "a bullet list of 4-6 benefits, one per line",
  pros_cons: "two sections, 'Pros' and 'Cons', 3-5 short bullets each",
  comparison: "a short comparison summary paragraph",
  instagram_caption: "an Instagram caption with a hook and a call to action",
  facebook_caption: "a Facebook post caption",
  pinterest_description: "a Pinterest pin description (under 500 characters)",
  video_script: "a 20-30 second short video script with scene directions",
  hooks: "5 scroll-stopping hook lines",
  hashtags: "12 relevant hashtags on one line",
  gift_guide: "a gift guide blurb (60-100 words)",
} as const;
export type ContentKind = keyof typeof CONTENT_KINDS;

export interface GenerateInput {
  userId: string;
  productId?: string | null;
  kind: ContentKind;
  market: "IN" | "US";
  language: string;
  tone: string;
  platform?: string;
  facts: { name: string; brand?: string | null; shortDescription?: string | null; specifications?: Record<string, string>; pros?: string[]; cons?: string[]; price?: string | null };
}

export type GenerateResult =
  | { ok: true; text: string; cached: boolean }
  | { ok: false; code: "disabled" | "no_key" | "quota" | "rate_limited" | "timeout" | "api_error" | "empty" | "no_db"; message: string };

const inflight = new Map<string, Promise<GenerateResult>>();
const lastCallByUser = new Map<string, number>();
const MIN_GAP_MS = 2500;

export const aiConfig = () => ({
  model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
  dailyLimit: Number(process.env.GEMINI_DAILY_LIMIT || 50),
  keyPresent: Boolean(process.env.GEMINI_API_KEY),
});

export function buildPrompt(i: GenerateInput): string {
  const f = i.facts;
  const facts = [
    `Product: ${f.name}`,
    f.brand && `Brand: ${f.brand}`,
    f.shortDescription && `Description: ${f.shortDescription}`,
    f.price && `Listed price: ${f.price}`,
    f.specifications && Object.keys(f.specifications).length && `Specifications: ${JSON.stringify(f.specifications)}`,
    f.pros?.length && `Pros: ${f.pros.join("; ")}`,
    f.cons?.length && `Cons: ${f.cons.join("; ")}`,
  ].filter(Boolean).join("\n");
  return [
    `You write content for LUMI, an affiliate product-discovery site. Write ${CONTENT_KINDS[i.kind]}.`,
    `Language: ${i.language}. Market: ${i.market === "IN" ? "India" : "United States"}. Tone: ${i.tone}.${i.platform ? ` Platform: ${i.platform}.` : ""}`,
    "Strict rules: use ONLY the facts below. Never invent specifications, measurements, ratings, reviews, certifications, prices, discounts or performance claims. If a fact is missing, leave it out. Do not claim LUMI sells the product. Output only the content, no preamble.",
    "",
    "FACTS:",
    facts,
  ].join("\n");
}

async function callGemini(prompt: string, model: string): Promise<{ text: string; promptTokens?: number; outputTokens?: number }> {
  const key = process.env.GEMINI_API_KEY!;
  let lastErr: Error = new Error("unknown");
  for (let attempt = 0; attempt < 3; attempt++) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 20_000);
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.6, maxOutputTokens: 800 } }),
        signal: ctl.signal,
      });
      if (res.status === 429 || res.status >= 500) {
        lastErr = Object.assign(new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`), { status: res.status });
        if (attempt < 2) { await new Promise((r) => setTimeout(r, 800 * 2 ** attempt)); continue; }
        throw lastErr;
      }
      const body = await res.json().catch(() => null);
      if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}: ${JSON.stringify(body?.error ?? body).slice(0, 300)}`), { status: res.status });
      const text = body?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("").trim() ?? "";
      return { text, promptTokens: body?.usageMetadata?.promptTokenCount, outputTokens: body?.usageMetadata?.candidatesTokenCount };
    } catch (e) {
      if ((e as Error).name === "AbortError") { lastErr = Object.assign(new Error("timeout"), { timeout: true }); if (attempt < 2) continue; }
      throw (e as { timeout?: boolean }).timeout || (e as Error).name === "AbortError" ? lastErr : e;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr;
}

export async function startOfTodayUtc() {
  const d = new Date(); d.setUTCHours(0, 0, 0, 0); return d.toISOString();
}

export async function generate(input: GenerateInput): Promise<GenerateResult> {
  const db = adminClient();
  if (!db) return { ok: false, code: "no_db", message: "Database is not configured." };
  const cfg = aiConfig();
  if (!cfg.keyPresent) return { ok: false, code: "no_key", message: "GEMINI_API_KEY is not set on the server." };

  const { data: flag } = await db.from("site_settings").select("value").eq("key", "ai_enabled").maybeSingle();
  if (flag && flag.value === false) return { ok: false, code: "disabled", message: "AI generation is switched off by the owner." };

  const prompt = buildPrompt(input);
  const hash = createHash("sha256").update(prompt + "|" + cfg.model).digest("hex");

  const since = new Date(Date.now() - 24 * 3600_000).toISOString();
  const { data: hit } = await db.from("ai_generations").select("output").eq("request_hash", hash).gte("created_at", since).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (hit) {
    await db.from("ai_usage").insert({ user_id: input.userId, model: cfg.model, success: true, cached: true });
    return { ok: true, text: hit.output, cached: true };
  }

  const existing = inflight.get(hash);
  if (existing) return existing;

  const last = lastCallByUser.get(input.userId) ?? 0;
  if (Date.now() - last < MIN_GAP_MS) return { ok: false, code: "rate_limited", message: "Please wait a few seconds between generations." };
  lastCallByUser.set(input.userId, Date.now());

  const run = (async (): Promise<GenerateResult> => {
    const { count } = await db.from("ai_usage").select("id", { count: "exact", head: true }).eq("cached", false).gte("created_at", await startOfTodayUtc());
    if ((count ?? 0) >= cfg.dailyLimit) return { ok: false, code: "quota", message: `Daily application limit of ${cfg.dailyLimit} requests reached. It resets at 00:00 UTC.` };
    try {
      const r = await callGemini(prompt, cfg.model);
      if (!r.text) {
        await db.from("ai_usage").insert({ user_id: input.userId, model: cfg.model, success: false, error: "Empty response" });
        return { ok: false, code: "empty", message: "Gemini returned no content. Nothing was saved." };
      }
      await db.from("ai_usage").insert({ user_id: input.userId, model: cfg.model, success: true, prompt_tokens: r.promptTokens, output_tokens: r.outputTokens });
      await db.from("ai_generations").insert({ user_id: input.userId, product_id: input.productId ?? null, kind: input.kind, params: { market: input.market, language: input.language, tone: input.tone, platform: input.platform }, request_hash: hash, output: r.text });
      return { ok: true, text: r.text, cached: false };
    } catch (e) {
      const err = e as Error & { status?: number; timeout?: boolean };
      await db.from("ai_usage").insert({ user_id: input.userId, model: cfg.model, success: false, error: err.message.slice(0, 500) });
      if (err.timeout) return { ok: false, code: "timeout", message: "Gemini timed out. Try again shortly." };
      if (err.status === 429) return { ok: false, code: "quota", message: "Gemini reports its own quota/rate limit is exhausted. " + err.message };
      return { ok: false, code: "api_error", message: err.message };
    }
  })();
  inflight.set(hash, run);
  try { return await run; } finally { inflight.delete(hash); }
}
