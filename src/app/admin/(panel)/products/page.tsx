import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { Badge, PageHead, ActionButton } from "@/components/admin/kit";
import { deleteProduct, setProductStatus } from "../../actions";

const STATUSES = ["research", "draft", "ready_for_review", "approved", "scheduled", "published", "hidden", "archived", "broken_affiliate_link", "price_verification_required"];

export default async function Products({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const { q = "", status = "" } = await searchParams;
  const s = (await getSession())!;
  const db = await createClient();
  let query = db.from("products").select("id,name,slug,brand,status,featured,trending,updated_at,categories!products_category_id_fkey(name)").order("updated_at", { ascending: false }).limit(200);
  if (status) query = query.eq("status", status);
  if (q) query = query.ilike("name", `%${q.replace(/[%,]/g, " ")}%`);
  const { data: rows, error } = await query;
  return (<>
    <PageHead title="Products" sub="Status shown here is the real database state.">
      {can(s.role, "products.edit") && <Link href="/admin/products/new" className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-paper hover:bg-amber-deep">Add product</Link>}
    </PageHead>
    <form className="mb-4 flex flex-wrap gap-2">
      <input name="q" defaultValue={q} placeholder="Search name" aria-label="Search products" className="rounded-lg border border-line bg-white px-3 py-2 text-sm" />
      <select name="status" defaultValue={status} aria-label="Filter by status" className="rounded-lg border border-line bg-white px-3 py-2 text-sm"><option value="">All statuses</option>{STATUSES.map((x) => <option key={x} value={x}>{x.replace(/_/g, " ")}</option>)}</select>
      <button className="rounded-lg border border-line bg-white px-3 py-2 text-sm hover:border-ink">Filter</button>
    </form>
    {error && <p className="mb-3 text-sm text-ember">{error.message}</p>}
    <div className="overflow-x-auto rounded-2xl border border-line bg-white">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="border-b border-line text-xs text-muted"><tr><th className="p-3">Product</th><th>Category</th><th>Status</th><th>Updated</th><th /></tr></thead>
        <tbody>
          {rows?.map((p: any) => (
            <tr key={p.id} className="border-b border-line/60 last:border-0">
              <td className="p-3"><Link href={`/admin/products/${p.id}`} className="font-medium hover:underline">{p.name}</Link><div className="text-xs text-muted">{p.brand}{p.featured ? " · featured" : ""}{p.trending ? " · trending" : ""}</div></td>
              <td className="text-ink-2">{p.categories?.name ?? "—"}</td>
              <td><Badge value={p.status} /></td>
              <td className="text-xs text-muted">{new Date(p.updated_at).toLocaleDateString("en-GB")}</td>
              <td className="space-x-3 pr-3 text-right">
                {can(s.role, "products.approve") && p.status !== "published" && <ActionButton run={() => setProductStatus(p.id, "published")} confirm="Publish this product to the live site?">Publish</ActionButton>}
                {can(s.role, "products.approve") && p.status === "published" && <ActionButton run={() => setProductStatus(p.id, "hidden")}>Hide</ActionButton>}
                {can(s.role, "products.delete") && <ActionButton run={() => deleteProduct(p.id)} confirm={`Delete “${p.name}” permanently?`} className="text-ember">Delete</ActionButton>}
              </td>
            </tr>
          ))}
          {!rows?.length && <tr><td colSpan={5} className="p-8 text-center text-sm text-muted">No products yet.</td></tr>}
        </tbody>
      </table>
    </div>
  </>);
}
