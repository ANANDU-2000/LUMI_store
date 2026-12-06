import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { ActionForm, Card, Field, PageHead, Pending, Stat, inputCls } from "@/components/admin/kit";
import { importReport } from "../../actions";

function Bars({ rows }: { rows: [string, number][] }) {
  return rows.length ? <ul className="space-y-2">{rows.map(([k, v]) => <li key={k} className="text-sm"><div className="flex justify-between"><span>{k}</span><span className="text-muted">{v}</span></div><div className="mt-1 h-1.5 rounded-full bg-paper-2"><div className="h-1.5 rounded-full bg-amber" style={{ width: `${(v / rows[0][1]) * 100}%` }} /></div></li>)}</ul> : <p className="text-sm text-muted">No data in this range.</p>;
}

const RANGES: Record<string, number> = { today: 0, yesterday: 1, "7d": 7, "30d": 30 };

export default async function Analytics({ searchParams }: { searchParams: Promise<{ range?: string; market?: string; from?: string; to?: string }> }) {
  const sp = await searchParams;
  const s = (await getSession())!;
  const db = await createClient();
  const range = sp.range ?? "7d"; const market = sp.market === "IN" || sp.market === "US" ? sp.market : "";
  const startDay = new Date(); startDay.setUTCHours(0, 0, 0, 0);
  let from = new Date(startDay), to = new Date(startDay.getTime() + 86400000);
  if (range === "today") from = startDay;
  else if (range === "yesterday") { from = new Date(startDay.getTime() - 86400000); to = startDay; }
  else if (range === "custom" && sp.from && sp.to) { from = new Date(sp.from); to = new Date(new Date(sp.to).getTime() + 86400000); }
  else from = new Date(startDay.getTime() - (RANGES[range] ?? 7) * 86400000);
  const f = (q: any) => { q = q.gte("created_at", from.toISOString()).lt("created_at", to.toISOString()); return market ? q.eq("market", market) : q; };

  const [{ data: events }, { data: clicks }, { count: published }, { count: total }, { count: draft }, { count: srcs }, { data: reports }, { data: sources }, { data: social }] = await Promise.all([
    f(db.from("analytics_events").select("event,product_id,visitor_hash,market,products(name)").limit(20000)),
    f(db.from("affiliate_clicks").select("product_id,source_id,market,products(name),affiliate_sources(name)").limit(20000)),
    db.from("products").select("id", { count: "exact", head: true }).eq("status", "published"),
    db.from("products").select("id", { count: "exact", head: true }),
    db.from("products").select("id", { count: "exact", head: true }).in("status", ["draft", "research"]),
    db.from("affiliate_sources").select("id", { count: "exact", head: true }).eq("active", true),
    db.from("affiliate_reports").select("*, affiliate_sources(name)").order("period_end", { ascending: false }).limit(50),
    db.from("affiliate_sources").select("id,name"),
    db.from("social_posts").select("status"),
  ]);
  const views = (events ?? []).filter((e: any) => e.event === "product_view");
  const unique = new Set((events ?? []).map((e: any) => e.visitor_hash)).size;
  const tally = (arr: any[], key: (x: any) => string | undefined) => { const m = new Map<string, number>(); arr.forEach((x) => { const k = key(x); if (k) m.set(k, (m.get(k) ?? 0) + 1); }); return [...m].sort((a, b) => b[1] - a[1]).slice(0, 8); };
  const topClicked = tally(clicks ?? [], (c) => c.products?.name);
  const bySource = tally(clicks ?? [], (c) => c.affiliate_sources?.name ?? "Custom");
  const byMarket = tally(clicks ?? [], (c) => c.market);
  const ctr = views.length ? ((clicks?.length ?? 0) / views.length) * 100 : null;
  const sum = (k: string) => (reports ?? []).reduce((a: number, r: any) => a + Number(r[k] ?? 0), 0);
  const link = (r: string) => `/admin/analytics?range=${r}${market ? `&market=${market}` : ""}`;
  return (<>
    <PageHead title="Analytics" sub="First-party data recorded by LUMI. Nothing here is estimated." />
    <div className="mb-5 flex flex-wrap gap-2 text-sm">{["today", "yesterday", "7d", "30d"].map((r) => <a key={r} href={link(r)} className={`rounded-full border px-3 py-1 ${r === range ? "border-ink bg-ink text-paper" : "border-line bg-white"}`}>{r}</a>)}
      {["", "IN", "US"].map((m) => <a key={m} href={`/admin/analytics?range=${range}${m ? `&market=${m}` : ""}`} className={`rounded-full border px-3 py-1 ${m === market ? "border-ink bg-ink text-paper" : "border-line bg-white"}`}>{m || "All markets"}</a>)}
      <form className="flex items-center gap-1"><input type="hidden" name="range" value="custom" /><input type="date" name="from" aria-label="From" className="rounded-lg border border-line px-2 py-1" /><input type="date" name="to" aria-label="To" className="rounded-lg border border-line px-2 py-1" /><button className="rounded-lg border border-line bg-white px-2 py-1">Apply</button></form></div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Stat label="Total products" value={total ?? 0} /><Stat label="Published" value={published ?? 0} /><Stat label="Draft / research" value={draft ?? 0} /><Stat label="Active affiliate sources" value={srcs ?? 0} />
      <Stat label="Product page views" value={views.length} /><Stat label="Outbound affiliate clicks" value={clicks?.length ?? 0} note="Clicks, not sales" />
      <Stat label="Unique visitors" value={unique} note="Daily-hashed, approximate across days" /><Stat label="Click-through rate" value={ctr == null ? "n/a" : `${ctr.toFixed(1)}%`} note="Clicks ÷ product views" />
    </div>
    <div className="mt-6 grid gap-4 lg:grid-cols-3"><Card title="Top clicked products"><Bars rows={topClicked} /></Card><Card title="Affiliate source distribution"><Bars rows={bySource} /></Card><Card title="Market distribution (clicks)"><Bars rows={byMarket} /></Card></div>
    <h2 className="mb-3 mt-10 font-display text-2xl">Affiliate earnings</h2>
    <Pending>Earnings come only from reports you import from an affiliate network. LUMI never calculates revenue from clicks.</Pending>
    <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
      <Stat label="Outbound clicks (LUMI)" value={clicks?.length ?? 0} /><Stat label="Orders reported" value={reports?.length ? sum("orders") : "—"} /><Stat label="Approved" value={reports?.length ? sum("approved_commission").toFixed(2) : "—"} />
      <Stat label="Pending" value={reports?.length ? sum("pending_commission").toFixed(2) : "—"} /><Stat label="Rejected" value={reports?.length ? sum("rejected_commission").toFixed(2) : "—"} /><Stat label="Paid" value={reports?.length ? sum("paid_commission").toFixed(2) : "—"} />
    </div>
    <p className="mt-2 text-xs text-muted">Amounts are summed as entered, across currencies; check the table below for each report’s currency.</p>
    {can(s.role, "affiliate.reports") && <div className="mt-4 grid gap-6 lg:grid-cols-2"><Card title="Record a report from your affiliate dashboard">
      <ActionForm action={importReport} submit="Save report">
        <Field label="Source"><select name="source_id" className={inputCls}><option value="">—</option>{sources?.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
        <div className="grid grid-cols-2 gap-3"><Field label="From"><input type="date" name="period_start" required className={inputCls} /></Field><Field label="To"><input type="date" name="period_end" required className={inputCls} /></Field>
          <Field label="Orders"><input type="number" name="orders" defaultValue={0} className={inputCls} /></Field><Field label="Currency"><select name="currency" className={inputCls}><option>INR</option><option>USD</option></select></Field>
          <Field label="Approved"><input type="number" step="0.01" name="approved" defaultValue={0} className={inputCls} /></Field><Field label="Pending"><input type="number" step="0.01" name="pending" defaultValue={0} className={inputCls} /></Field>
          <Field label="Rejected"><input type="number" step="0.01" name="rejected" defaultValue={0} className={inputCls} /></Field><Field label="Paid"><input type="number" step="0.01" name="paid" defaultValue={0} className={inputCls} /></Field></div>
      </ActionForm></Card>
      <Card title="Imported reports">{reports?.length ? <ul className="space-y-2 text-sm">{reports.map((r: any) => <li key={r.id}>{r.affiliate_sources?.name ?? "Source"} · {r.period_start} → {r.period_end} · {r.orders} orders · approved {r.approved_commission} {r.currency}</li>)}</ul> : <p className="text-sm text-muted">No reports imported.</p>}</Card></div>}
    <h2 className="mb-3 mt-10 font-display text-2xl">Social content</h2>
    <Card><p className="text-sm text-ink-2">{social?.length ? `${social.length} posts: ${["published", "scheduled", "draft", "failed"].map((st) => `${social.filter((p) => p.status === st).length} ${st}`).join(", ")}.` : "No social posts yet."} Platform performance metrics (reach, likes) appear only after an official API is connected.</p></Card>
  </>);
}
