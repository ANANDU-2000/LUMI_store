"use client";
import { useState } from "react";
import { Sortable } from "@/components/admin/Sortable";
import { ActionButton, Badge, inputCls } from "@/components/admin/kit";
import { reorderSections, saveSection, setSectionProducts } from "../../actions";

type Sec = { id: string; key: string; title: string; subtitle: string | null; kind: string; enabled: boolean; show_desktop: boolean; show_mobile: boolean; variant: string };
type Prod = { id: string; name: string; status: string };

function Picker({ section, initial, products, canEdit }: { section: Sec; initial: string[]; products: Prod[]; canEdit: boolean }) {
  const [ids, setIds] = useState(initial);
  const byId = new Map(products.map((p) => [p.id, p]));
  const persist = async (next: string[]) => { setIds(next); await setSectionProducts(section.id, next); };
  return (
    <div className="mt-3 space-y-2">
      <p className="text-xs font-medium">Products in this section (drag to reorder)</p>
      {ids.length ? <Sortable key={ids.join()} onReorder={persist} items={ids.map((id) => ({ id, node: (
        <div className="flex items-center justify-between text-sm"><span>{byId.get(id)?.name ?? "Unknown"} {byId.get(id) && <Badge value={byId.get(id)!.status} />}</span>
          {canEdit && <ActionButton run={() => persist(ids.filter((x) => x !== id))} className="text-ember">Remove</ActionButton>}</div>) }))} />
        : <p className="text-xs text-muted">None selected. The section stays hidden on the site until it has products.</p>}
      {canEdit && <select className={inputCls} value="" onChange={(e) => e.target.value && persist([...ids, e.target.value])} aria-label="Add a product"><option value="">Add a product…</option>{products.filter((p) => !ids.includes(p.id)).map((p) => <option key={p.id} value={p.id}>{p.name} ({p.status})</option>)}</select>}
    </div>
  );
}

export function SectionList({ sections, picks, products, canEdit }: { sections: Sec[]; picks: { section_id: string; product_id: string }[]; products: Prod[]; canEdit: boolean }) {
  return (
    <Sortable onReorder={reorderSections} items={sections.map((s) => ({ id: s.id, node: (
      <details>
        <summary className="flex cursor-pointer items-center justify-between gap-2 text-sm"><span className="font-medium">{s.title}</span><span className="text-xs text-muted">{s.kind}{!s.enabled ? " · disabled" : ""}</span></summary>
        <form action={saveSection} className="mt-3 grid gap-3 sm:grid-cols-2">
          <input type="hidden" name="id" value={s.id} />
          <label className="text-xs">Title<input name="title" defaultValue={s.title} className={inputCls} disabled={!canEdit} /></label>
          <label className="text-xs">Subtitle<input name="subtitle" defaultValue={s.subtitle ?? ""} className={inputCls} disabled={!canEdit} /></label>
          <label className="text-xs">Background<select name="variant" defaultValue={s.variant} className={inputCls} disabled={!canEdit}><option value="default">Plain</option><option value="tinted">Tinted</option><option value="dark">Dark</option></select></label>
          <div className="flex flex-wrap items-end gap-4 text-xs">
            <label className="flex items-center gap-1.5"><input type="checkbox" name="enabled" defaultChecked={s.enabled} disabled={!canEdit} />Enabled</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" name="show_desktop" defaultChecked={s.show_desktop} disabled={!canEdit} />Desktop</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" name="show_mobile" defaultChecked={s.show_mobile} disabled={!canEdit} />Mobile</label>
          </div>
          {canEdit && <button className="w-fit rounded-lg bg-ink px-3 py-1.5 text-xs font-medium text-paper">Save section</button>}
        </form>
        {(s.kind === "products" || s.kind === "comparison") && <Picker section={s} initial={picks.filter((p) => p.section_id === s.id).map((p) => p.product_id)} products={products} canEdit={canEdit} />}
      </details>) }))} />
  );
}
