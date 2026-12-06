import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { aiConfig, CONTENT_KINDS, startOfTodayUtc } from "@/lib/gemini";
import { Card, PageHead, Stat, ActionButton, Pending } from "@/components/admin/kit";
import { Assistant } from "./Assistant";
import { setAiEnabled } from "../../actions";

export default async function AI() {
  const s = (await getSession())!;
  const db = await createClient();
  const cfg = aiConfig();
  const since = await startOfTodayUtc();
  const [{ data: today }, { data: products }, { data: flag }, { data: errors }] = await Promise.all([
    db.from("ai_usage").select("success,cached,prompt_tokens,output_tokens,created_at").gte("created_at", since).order("created_at", { ascending: false }),
    db.from("products").select("id,name").order("name").limit(300),
    db.from("site_settings").select("value").eq("key", "ai_enabled").maybeSingle(),
    db.from("ai_usage").select("error,created_at,model").eq("success", false).order("created_at", { ascending: false }).limit(8),
  ]);
  const real = (today ?? []).filter((u) => !u.cached);
  const ok = real.filter((u) => u.success).length, bad = real.length - ok;
  const tokens = real.reduce((a, u) => a + (u.prompt_tokens ?? 0) + (u.output_tokens ?? 0), 0);
  const enabled = flag ? flag.value !== false : true;
  return (<>
    <PageHead title="AI assistant" sub="Gemini drafts content from the facts you entered. Everything is a draft you must review.">
      {can(s.role, "settings.manage") && <ActionButton run={() => setAiEnabled(!enabled)} className="rounded-lg border border-line bg-white px-3 py-2">{enabled ? "Disable AI" : "Enable AI"}</ActionButton>}
    </PageHead>
    {!cfg.keyPresent && <div className="mb-4"><Pending>GEMINI_API_KEY is not set on the server, so generation is unavailable.</Pending></div>}
    <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      <Stat label="Requests today" value={real.length} note="Excludes cache hits" /><Stat label="Successful" value={ok} /><Stat label="Failed" value={bad} />
      <Stat label="Remaining app budget" value={Math.max(0, cfg.dailyLimit - real.length)} note={`of ${cfg.dailyLimit}/day (resets 00:00 UTC)`} />
      <Stat label="Tokens today" value={tokens || "n/a"} note={tokens ? "As reported by Gemini" : "Reported when available"} />
    </div>
    <p className="mb-4 text-xs text-muted">Model: <b>{cfg.model}</b> · Status: <b>{enabled ? "enabled" : "disabled"}</b> · Last request: {today?.[0] ? new Date(today[0].created_at).toLocaleTimeString("en-GB") : "none today"}. The application limit is our own safeguard; Google’s free tier has its own limits and may refuse requests sooner.</p>
    <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
      <Assistant products={products ?? []} kinds={Object.keys(CONTENT_KINDS)} canGenerate={can(s.role, "ai.generate") && enabled && cfg.keyPresent} />
      <Card title="Recent errors">{errors?.length ? <ul className="space-y-2 text-xs">{errors.map((e, i) => <li key={i} className="rounded-lg bg-ember/5 p-2"><span className="text-muted">{new Date(e.created_at).toLocaleString("en-GB")}</span><br />{e.error}</li>)}</ul> : <p className="text-sm text-muted">No failures recorded.</p>}</Card>
    </div>
  </>);
}
