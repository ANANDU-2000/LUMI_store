import "server-only";
import { adminClient } from "@/lib/supabase/admin";
import { runLinkCheck } from "@/app/admin/actions";
import { publishToPlatform } from "@/lib/social";

const MAX_ATTEMPTS = 3;
const PRICE_STALE_DAYS = 14;

type Db = NonNullable<ReturnType<typeof adminClient>>;

/** Runs one workflow idempotently for a key (e.g. the date). Bounded retries: a workflow that failed MAX_ATTEMPTS times is not run again for that key. */
export async function runWorkflow(db: Db, name: string, key: string, fn: () => Promise<Record<string, unknown>>) {
  const { data: existing } = await db.from("workflow_runs").select("*").eq("workflow", name).eq("idempotency_key", key).maybeSingle();
  if (existing?.status === "succeeded") return { name, skipped: "already succeeded" };
  if (existing && existing.attempts >= MAX_ATTEMPTS) return { name, skipped: "max attempts reached" };
  const attempts = (existing?.attempts ?? 0) + 1;
  if (existing) await db.from("workflow_runs").update({ status: "running", attempts, started_at: new Date().toISOString(), error: null }).eq("id", existing.id);
  else await db.from("workflow_runs").insert({ workflow: name, idempotency_key: key, attempts });
  try {
    const detail = await fn();
    await db.from("workflow_runs").update({ status: "succeeded", finished_at: new Date().toISOString() }).eq("workflow", name).eq("idempotency_key", key);
    await db.from("audit_logs").insert({ action: `workflow.${name}`, entity: "workflow", entity_id: key, detail });
    return { name, ok: true, detail };
  } catch (e) {
    const error = (e as Error).message.slice(0, 500);
    await db.from("workflow_runs").update({ status: "failed", finished_at: new Date().toISOString(), error }).eq("workflow", name).eq("idempotency_key", key);
    return { name, ok: false, error };
  }
}

export async function runDaily() {
  const db = adminClient();
  if (!db) return { error: "database not configured" };
  const day = new Date().toISOString().slice(0, 10);
  const results = [];

  results.push(await runWorkflow(db, "affiliate_link_check", day, async () => {
    const { data: links } = await db.from("affiliate_links").select("id").eq("active", true).order("last_tested_at", { ascending: true, nullsFirst: true }).limit(25);
    for (const l of links ?? []) await runLinkCheck(l.id);
    // Flag published products whose every active link is verifiably broken.
    const { data: pubs } = await db.from("products").select("id").eq("status", "published");
    let flagged = 0;
    for (const p of pubs ?? []) {
      const { data: ls } = await db.from("affiliate_links").select("status").eq("product_id", p.id).eq("active", true);
      if (ls?.length && ls.every((x) => x.status === "broken")) { await db.from("products").update({ status: "broken_affiliate_link" }).eq("id", p.id); flagged++; }
    }
    return { checked: links?.length ?? 0, flagged };
  }));

  results.push(await runWorkflow(db, "price_verification", day, async () => {
    const cutoff = new Date(Date.now() - PRICE_STALE_DAYS * 86400000).toISOString();
    const { data } = await db.from("products").update({ price_verified: false }).eq("price_verified", true).lt("last_verified_at", cutoff).select("id");
    return { priceHiddenUntilReverified: data?.length ?? 0 };
  }));

  results.push(await runWorkflow(db, "publish_scheduled_products", day, async () => {
    const { data } = await db.from("products").update({ status: "published", published_at: new Date().toISOString() }).eq("status", "scheduled").lte("scheduled_for", new Date().toISOString()).select("id");
    return { published: data?.length ?? 0 };
  }));

  results.push(await runWorkflow(db, "social_due_posts", day, async () => {
    const { data: due } = await db.from("social_posts").select("id,platform").eq("status", "scheduled").lte("scheduled_at", new Date().toISOString());
    const { data: accts } = await db.from("social_accounts").select("platform,connected");
    let failed = 0;
    for (const p of due ?? []) {
      const r = await publishToPlatform(p.platform, Boolean(accts?.find((a) => a.platform === p.platform)?.connected));
      if (r.ok) await db.from("social_posts").update({ status: "published", published_at: new Date().toISOString(), platform_post_id: r.platformPostId, platform_response: r.response as object }).eq("id", p.id);
      else { failed++; await db.from("social_posts").update({ status: r.retryable ? "retry_required" : "failed", error_message: r.error }).eq("id", p.id); }
    }
    return { due: due?.length ?? 0, failed };
  }));

  results.push(await runWorkflow(db, "daily_summary", day, async () => {
    const since = new Date(Date.now() - 86400000).toISOString();
    const [c, v] = await Promise.all([db.from("affiliate_clicks").select("id", { count: "exact", head: true }).gte("created_at", since), db.from("analytics_events").select("id", { count: "exact", head: true }).gte("created_at", since)]);
    return { clicksLast24h: c.count ?? 0, eventsLast24h: v.count ?? 0 };
  }));
  return { day, results };
}
