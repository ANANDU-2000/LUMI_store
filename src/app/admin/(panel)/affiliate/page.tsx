import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { ActionButton, ActionForm, Badge, Card, Field, PageHead, Pending, inputCls } from "@/components/admin/kit";
import { checkLink, saveAffiliateSource } from "../../actions";

export default async function Affiliate() {
  const s = (await getSession())!;
  const db = await createClient();
  const [{ data: sources }, { data: links }] = await Promise.all([
    db.from("affiliate_sources").select("*").order("name"),
    db.from("affiliate_links").select("id,market,status,last_tested_at,last_http_status,destination_url,products(name),affiliate_sources(name)").order("last_tested_at", { ascending: true, nullsFirst: true }).limit(100),
  ]);
  const owner = can(s.role, "affiliate.sources");
  return (<>
    <PageHead title="Affiliate sources" sub="LUMI never invents tracking IDs or approvals. Enter only what your accounts actually issue." />
    <div className="grid gap-6 lg:grid-cols-2">
      {sources?.map((src) => (
        <Card key={src.id} title={`${src.name}${src.market ? ` · ${src.market}` : ""}`} action={<Badge value={src.status} />}>
          <p className="mb-3 text-xs text-ink-2">API: <b>{src.api_status.replace(/_/g, " ")}</b>. {src.api_status === "not_available" && "Manual links and CSV/manual reporting only."}</p>
          {owner ? (
            <ActionForm action={saveAffiliateSource}>
              <input type="hidden" name="id" value={src.id} /><input type="hidden" name="name" value={src.name} /><input type="hidden" name="network" value={src.network} /><input type="hidden" name="market" value={src.market ?? ""} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Tracking ID (from your account)"><input name="tracking_id" defaultValue={src.tracking_id ?? ""} className={inputCls} /></Field>
                <Field label="Program status"><select name="status" defaultValue={src.status} className={inputCls}>{["pending", "applied", "approved", "rejected", "manual"].map((x) => <option key={x}>{x}</option>)}</select></Field>
                <Field label="API status"><select name="api_status" defaultValue={src.api_status} className={inputCls}>{["not_available", "pending_credentials", "configured"].map((x) => <option key={x}>{x}</option>)}</select></Field>
                <label className="flex items-end gap-2 pb-2 text-xs"><input type="checkbox" name="active" defaultChecked={src.active} />Active</label>
              </div>
              <Field label="Notes"><textarea name="registration_notes" rows={2} defaultValue={src.registration_notes ?? ""} className={inputCls} /></Field>
            </ActionForm>
          ) : <p className="text-sm text-ink-2">{src.registration_notes}</p>}
        </Card>
      ))}
      <Card title="Add another source">
        {owner ? <ActionForm action={saveAffiliateSource} submit="Add source">
          <Field label="Name"><input name="name" required className={inputCls} /></Field>
          <Field label="Network"><select name="network" className={inputCls}><option value="other">Other network</option><option value="direct">Direct brand program</option><option value="custom">Custom links</option></select></Field>
          <Field label="Market"><select name="market" className={inputCls}><option value="">Any</option><option value="IN">India</option><option value="US">US</option></select></Field>
        </ActionForm> : <Pending>Only the owner can add sources.</Pending>}
      </Card>
    </div>
    <h2 className="mb-3 mt-10 font-display text-2xl">Link health</h2>
    <div className="overflow-x-auto rounded-2xl border border-line bg-white">
      <table className="w-full min-w-[640px] text-left text-sm"><thead className="border-b border-line text-xs text-muted"><tr><th className="p-3">Product</th><th>Source</th><th>Market</th><th>Status</th><th>Last checked</th><th /></tr></thead>
        <tbody>{links?.map((l: any) => (<tr key={l.id} className="border-b border-line/60 last:border-0"><td className="p-3">{l.products?.name}</td><td>{l.affiliate_sources?.name ?? "Custom"}</td><td>{l.market}</td><td><Badge value={l.status} /></td><td className="text-xs text-muted">{l.last_tested_at ? new Date(l.last_tested_at).toLocaleString("en-GB") : "never"}</td><td className="pr-3 text-right">{can(s.role, "affiliate.links") && <ActionButton run={() => checkLink(l.id)}>Test</ActionButton>}</td></tr>))}
          {!links?.length && <tr><td colSpan={6} className="p-8 text-center text-muted">No affiliate links yet. Add them on a product page.</td></tr>}</tbody></table>
    </div>
    <p className="mt-2 text-xs text-muted">Daily automatic checks run via the scheduled job (see Setup). Some retailers block automated checks; those show as “untested”, not “broken”.</p>
  </>);
}
