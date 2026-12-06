"use client";
import { ActionButton, ActionForm, Badge, Card, Field, inputCls } from "@/components/admin/kit";
import { checkLink, deleteAffiliateLink, saveAffiliateLink } from "../../../actions";

export function LinksPanel({ productId, links, sources, canEdit }: { productId: string; links: any[]; sources: { id: string; name: string; market: string | null }[]; canEdit: boolean }) {
  return (
    <Card title="Affiliate destinations">
      <ul className="space-y-3">
        {links.map((l) => (
          <li key={l.id} className="rounded-xl border border-line p-3 text-sm">
            <div className="flex items-center justify-between gap-2"><span className="font-medium">{l.affiliate_sources?.name ?? "Custom"} · {l.market}</span><Badge value={l.status} /></div>
            <p className="mt-1 break-all text-xs text-muted">{l.destination_url}</p>
            <p className="mt-1 text-[11px] text-muted">{l.last_tested_at ? `Last tested ${new Date(l.last_tested_at).toLocaleString("en-GB")}${l.last_http_status ? ` (HTTP ${l.last_http_status})` : ""}` : "Never tested"}{l.status === "untested" && l.last_tested_at ? " — retailer blocked the automated check; open it manually" : ""}</p>
            {canEdit && <div className="mt-2 flex gap-4"><ActionButton run={() => checkLink(l.id)}>Test link</ActionButton><ActionButton run={() => deleteAffiliateLink(l.id, productId)} confirm="Remove this link?" className="text-ember">Remove</ActionButton></div>}
          </li>
        ))}
        {!links.length && <li className="text-sm text-muted">No links yet. The product cannot send visitors anywhere until one is added.</li>}
      </ul>
      {canEdit && (
        <div className="mt-5 border-t border-line pt-4">
          <h3 className="mb-3 text-xs font-semibold">Add destination</h3>
          <ActionForm action={saveAffiliateLink} submit="Add link">
            <input type="hidden" name="product_id" value={productId} />
            <Field label="Source"><select name="source_id" className={inputCls}><option value="">Custom / other</option>{sources.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
            <Field label="Market"><select name="market" className={inputCls}><option value="IN">India</option><option value="US">United States</option></select></Field>
            <Field label="Your affiliate URL" hint="Paste the exact tagged link from your affiliate account."><input name="destination_url" required placeholder="https://…" className={inputCls} /></Field>
            <Field label="Tracking ID (optional)"><input name="tracking_identifier" className={inputCls} /></Field>
            <Field label="Commission info (optional)"><input name="commission_info" className={inputCls} /></Field>
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" name="is_primary" />Primary for this market</label>
          </ActionForm>
        </div>
      )}
    </Card>
  );
}
