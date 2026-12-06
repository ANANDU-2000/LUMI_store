import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { ActionButton, ActionForm, Badge, Card, Field, PageHead, inputCls } from "@/components/admin/kit";
import { Sortable } from "@/components/admin/Sortable";
import { deleteCategory, reorderCategories, saveCategory } from "../../actions";

export default async function Categories({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const { edit } = await searchParams;
  const s = (await getSession())!; const manage = can(s.role, "categories.manage");
  const db = await createClient();
  const { data: cats } = await db.from("categories").select("*").order("position");
  const current = cats?.find((c) => c.id === edit);
  return (<>
    <PageHead title="Categories" sub="Drag to reorder. Changes save automatically and update the site." />
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div>
        {manage ? <Sortable key={cats?.map((c) => c.id).join()} onReorder={reorderCategories} items={(cats ?? []).map((c) => ({ id: c.id, node: (
          <div className="flex items-center justify-between gap-2 text-sm"><span className={c.parent_id ? "pl-4 text-ink-2" : "font-medium"}>{c.name}{!c.visible && <span className="ml-2"><Badge value="hidden" /></span>}</span>
            <span className="space-x-3 whitespace-nowrap"><a className="text-xs underline" href={`/admin/categories?edit=${c.id}`}>Edit</a><ActionButton run={() => deleteCategory(c.id)} confirm={`Delete “${c.name}”? Products keep existing but lose this category.`} className="text-ember">Delete</ActionButton></span></div>) }))} />
          : <ul className="space-y-2">{cats?.map((c) => <li key={c.id} className="rounded-xl border border-line bg-white px-4 py-2.5 text-sm">{c.name}</li>)}</ul>}
        {!cats?.length && <p className="text-sm text-muted">No categories yet.</p>}
      </div>
      {manage && (
        <Card title={current ? `Edit: ${current.name}` : "Add category"}>
          <ActionForm action={saveCategory} key={current?.id ?? "new"}>
            {current && <input type="hidden" name="id" value={current.id} />}
            <Field label="Name"><input name="name" required defaultValue={current?.name} className={inputCls} /></Field>
            <Field label="Slug"><input name="slug" defaultValue={current?.slug} className={inputCls} /></Field>
            <Field label="Parent"><select name="parent_id" defaultValue={current?.parent_id ?? ""} className={inputCls}><option value="">None (top level)</option>{cats?.filter((c) => c.id !== current?.id && !c.parent_id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
            <Field label="Description"><textarea name="description" rows={2} defaultValue={current?.description ?? ""} className={inputCls} /></Field>
            <Field label="Cover image URL"><input name="cover_image_url" defaultValue={current?.cover_image_url ?? ""} className={inputCls} /></Field>
            <Field label="Icon name"><input name="icon" defaultValue={current?.icon ?? ""} className={inputCls} /></Field>
            <Field label="SEO title"><input name="seo_title" defaultValue={current?.seo_title ?? ""} className={inputCls} /></Field>
            <Field label="SEO description"><input name="seo_description" defaultValue={current?.seo_description ?? ""} className={inputCls} /></Field>
            <div className="flex gap-5 text-sm"><label className="flex items-center gap-2"><input type="checkbox" name="visible" defaultChecked={current?.visible ?? true} />Visible</label><label className="flex items-center gap-2"><input type="checkbox" name="featured" defaultChecked={current?.featured ?? false} />Featured</label></div>
          </ActionForm>
        </Card>
      )}
    </div>
  </>);
}
