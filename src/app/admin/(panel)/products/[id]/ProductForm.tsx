"use client";
import { useState } from "react";
import { ActionForm, Field, inputCls } from "@/components/admin/kit";
import { ImagePicker, MetaFetcher } from "@/components/admin/ImagePicker";
import { saveProduct } from "../../../actions";
import { canSetProductStatus, type Role } from "@/lib/rbac";

const ALL = ["research", "draft", "ready_for_review", "approved", "scheduled", "published", "hidden", "archived", "broken_affiliate_link", "price_verification_required"];
const joinLines = (a?: string[] | null) => (a ?? []).join("\n");

export function ProductForm({ product, categories, canEdit, role }: { product: any; categories: { id: string; name: string; parent_id: string | null }[]; canEdit: boolean; role: Role }) {
  const [name, setName] = useState<string>(product?.name ?? "");
  const [desc, setDesc] = useState<string>(product?.short_description ?? "");
  const [imgKey, setImgKey] = useState(0);
  const [img, setImg] = useState<string | null>(product?.main_image_url ?? null);
  if (!canEdit) return <p className="rounded-2xl border border-line bg-white p-5 text-sm text-ink-2">Your role is read-only.</p>;
  const specs = product ? Object.entries(product.specifications ?? {}).map(([k, v]) => `${k}: ${v}`).join("\n") : "";
  return (
    <div className="rounded-2xl border border-line bg-white p-5">
      <ActionForm action={saveProduct} submit="Save product" className="space-y-5">
        {product && <input type="hidden" name="id" value={product.id} />}
        <MetaFetcher onFill={(m) => { if (m.title && !name) setName(m.title); if (m.description && !desc) setDesc(m.description); if (m.image) { setImg(m.image); setImgKey((k) => k + 1); } }} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Product name"><input name="name" required value={name} onChange={(e) => setName(e.target.value)} className={inputCls} /></Field>
          <Field label="URL slug" hint="Leave blank to generate"><input name="slug" defaultValue={product?.slug ?? ""} className={inputCls} /></Field>
          <Field label="Brand"><input name="brand" defaultValue={product?.brand ?? ""} className={inputCls} /></Field>
          <Field label="Category"><select name="category_id" defaultValue={product?.category_id ?? ""} className={inputCls}><option value="">None</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.parent_id ? "— " : ""}{c.name}</option>)}</select></Field>
        </div>
        <Field label="Short description"><textarea name="short_description" rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} className={inputCls} /></Field>
        <Field label="Full description"><textarea name="full_description" rows={5} defaultValue={product?.full_description ?? ""} className={inputCls} /></Field>
        <Field label="Main image"><ImagePicker key={imgKey} initial={img} /></Field>
        <Field label="Product video URL (optional)"><input name="video_url" defaultValue={product?.video_url ?? ""} className={inputCls} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Benefits (one per line)"><textarea name="benefits" rows={4} defaultValue={joinLines(product?.benefits)} className={inputCls} /></Field>
          <Field label="Limitations (one per line)"><textarea name="limitations" rows={4} defaultValue={joinLines(product?.limitations)} className={inputCls} /></Field>
          <Field label="Pros (one per line)"><textarea name="pros" rows={4} defaultValue={joinLines(product?.pros)} className={inputCls} /></Field>
          <Field label="Cons (one per line)"><textarea name="cons" rows={4} defaultValue={joinLines(product?.cons)} className={inputCls} /></Field>
        </div>
        <Field label="Specifications" hint="One per line as “Name: value”. Only facts you have verified."><textarea name="specifications" rows={4} defaultValue={specs} className={inputCls} /></Field>
        <Field label="Target audience"><input name="target_audience" defaultValue={product?.target_audience ?? ""} className={inputCls} /></Field>
        <div className="grid gap-4 sm:grid-cols-4">
          <Field label="Currency"><select name="currency" defaultValue={product?.currency ?? ""} className={inputCls}><option value="">—</option><option>INR</option><option>USD</option></select></Field>
          <Field label="Price"><input name="price" type="number" step="0.01" defaultValue={product?.price ?? ""} className={inputCls} /></Field>
          <Field label="Previous price"><input name="previous_price" type="number" step="0.01" defaultValue={product?.previous_price ?? ""} className={inputCls} /></Field>
          <label className="flex items-end gap-2 pb-2 text-xs"><input type="checkbox" name="price_verified" defaultChecked={product?.price_verified} />I verified this price today</label>
        </div>
        <p className="-mt-2 text-[11px] text-muted">Prices appear on the public site only when marked verified.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Original retailer"><input name="original_retailer" defaultValue={product?.original_retailer ?? ""} className={inputCls} /></Field>
          <Field label="Retailer product URL"><input name="retailer_product_url" defaultValue={product?.retailer_product_url ?? ""} className={inputCls} /></Field>
        </div>
        <Field label="Affiliate disclosure (optional override)"><input name="affiliate_disclosure" defaultValue={product?.affiliate_disclosure ?? ""} className={inputCls} /></Field>
        <div className="flex flex-wrap gap-5 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" name="featured" defaultChecked={product?.featured} />Featured</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="trending" defaultChecked={product?.trending} />Trending</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="market_IN" defaultChecked={product ? product.country_availability?.includes("IN") : true} />Available in India</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="market_US" defaultChecked={product ? product.country_availability?.includes("US") : true} />Available in US</label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="SEO title"><input name="seo_title" defaultValue={product?.seo_title ?? ""} className={inputCls} /></Field>
          <Field label="SEO description"><input name="seo_description" defaultValue={product?.seo_description ?? ""} className={inputCls} /></Field>
        </div>
        <Field label="Status" hint={role === "editor" ? "Editors can move products up to “ready for review”." : "“Published” makes it live immediately."}>
          <select name="status" defaultValue={product?.status ?? "draft"} className={inputCls}>{ALL.map((s) => <option key={s} value={s} disabled={!canSetProductStatus(role, s)}>{s.replace(/_/g, " ")}</option>)}</select>
        </Field>
      </ActionForm>
    </div>
  );
}
