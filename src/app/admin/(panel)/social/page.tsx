import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { ActionButton, ActionForm, Badge, Card, Field, PageHead, Pending, inputCls } from "@/components/admin/kit";
import { markManuallyPublished, saveSocialPost } from "../../actions";
import { CopyButton } from "./CopyButton";

const STATUSES = ["draft", "awaiting_approval", "scheduled", "failed", "retry_required"];

export default async function Social({ searchParams }: { searchParams: Promise<{ edit?: string; view?: string }> }) {
  const { edit, view = "month" } = await searchParams;
  const s = (await getSession())!;
  const db = await createClient();
  const [{ data: posts }, { data: products }, { data: accounts }] = await Promise.all([
    db.from("social_posts").select("*, products(name)").order("scheduled_at", { ascending: true, nullsFirst: false }).limit(300),
    db.from("products").select("id,name").order("name").limit(300),
    db.from("social_accounts").select("platform,connected,api_status"),
  ]);
  const cur = posts?.find((p) => p.id === edit);
  const now = new Date();
  const within = (d: string | null) => { if (!d) return false; const t = new Date(d); const diff = (t.getTime() - now.getTime()) / 86400000; return view === "day" ? t.toDateString() === now.toDateString() : view === "week" ? diff >= -1 && diff < 7 : t.getMonth() === now.getMonth() && t.getFullYear() === now.getFullYear(); };
  const cal = (posts ?? []).filter((p) => within(p.scheduled_at));
  const connected = (p: string) => accounts?.some((a) => a.platform === p && a.connected);
  return (<>
    <PageHead title="Social media studio" sub="Posts are marked Published only when a platform confirms it or a person confirms manual posting." />
    <div className="mb-5"><Pending>Automated publishing to Instagram, Facebook and Pinterest needs official API access (Meta app review / Pinterest app approval). Connected now: Instagram {connected("instagram") ? "yes" : "no"}, Facebook {connected("facebook") ? "yes" : "no"}, Pinterest {connected("pinterest") ? "yes" : "no"}. Until connected, use the manual flow: copy the caption, download the media, post it yourself, then mark it published.</Pending></div>
    <div className="grid gap-6 xl:grid-cols-[1fr_400px]">
      <div className="space-y-6">
        <Card title="Calendar" action={<div className="flex gap-3 text-xs">{["day", "week", "month"].map((v) => <a key={v} href={`/admin/social?view=${v}`} className={v === view ? "font-semibold underline" : "text-muted"}>{v}</a>)}</div>}>
          {cal.length ? <ul className="space-y-2 text-sm">{cal.map((p) => <li key={p.id} className="flex items-center justify-between gap-3 rounded-lg bg-paper px-3 py-2"><span><b className="capitalize">{p.platform}</b> · {p.products?.name ?? "No product"} <span className="text-xs text-muted">{p.scheduled_at && new Date(p.scheduled_at).toLocaleString("en-GB")}</span></span><Badge value={p.status} /></li>)}</ul> : <p className="text-sm text-muted">Nothing scheduled in this {view}.</p>}
        </Card>
        <Card title="All posts">
          <ul className="space-y-3">{posts?.map((p) => (
            <li key={p.id} className="rounded-xl border border-line p-3 text-sm">
              <div className="flex items-center justify-between"><span className="font-medium capitalize">{p.platform} · {p.content_type}</span><Badge value={p.status} /></div>
              <p className="mt-1 line-clamp-3 whitespace-pre-line text-ink-2">{p.caption}</p>
              {p.error_message && <p className="mt-1 text-xs text-ember">Platform error: {p.error_message}</p>}
              <div className="mt-2 flex flex-wrap gap-4"><a className="text-xs underline" href={`/admin/social?edit=${p.id}`}>Edit</a><CopyButton text={`${p.caption}\n\n${(p.hashtags ?? []).join(" ")}`} />
                {can(s.role, "social.approve") && p.status !== "published" && <ActionButton run={() => markManuallyPublished(p.id)} confirm="Confirm you posted this manually on the platform?">Mark as posted manually</ActionButton>}</div>
            </li>))}{!posts?.length && <li className="text-sm text-muted">No posts yet.</li>}</ul>
        </Card>
      </div>
      <Card title={cur ? "Edit post" : "New post"}>
        <ActionForm action={saveSocialPost} key={cur?.id ?? "new"}>
          {cur && <input type="hidden" name="id" value={cur.id} />}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Platform"><select name="platform" defaultValue={cur?.platform ?? "instagram"} className={inputCls}><option value="instagram">Instagram</option><option value="facebook">Facebook</option><option value="pinterest">Pinterest</option></select></Field>
            <Field label="Format"><select name="content_type" defaultValue={cur?.content_type ?? "static"} className={inputCls}>{["reel", "short_video", "static", "carousel", "pin", "comparison", "gift"].map((x) => <option key={x}>{x}</option>)}</select></Field>
          </div>
          <Field label="Product"><select name="product_id" defaultValue={cur?.product_id ?? ""} className={inputCls}><option value="">None</option>{products?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
          <Field label="Caption"><textarea name="caption" rows={6} defaultValue={cur?.caption ?? ""} className={inputCls} /></Field>
          <Field label="Hashtags"><input name="hashtags" defaultValue={(cur?.hashtags ?? []).join(" ")} className={inputCls} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Schedule"><input type="datetime-local" name="scheduled_at" defaultValue={cur?.scheduled_at?.slice(0, 16) ?? ""} className={inputCls} /></Field>
            <Field label="Status"><select name="status" defaultValue={cur?.status ?? "draft"} className={inputCls}>{STATUSES.map((x) => <option key={x} value={x}>{x.replace(/_/g, " ")}</option>)}</select></Field>
          </div>
        </ActionForm>
      </Card>
    </div>
  </>);
}
