import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { PageHead } from "@/components/admin/kit";
import { ProductForm } from "./ProductForm";
import { LinksPanel } from "./LinksPanel";

export default async function ProductEditor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = (await getSession())!;
  const db = await createClient();
  const { data: cats } = await db.from("categories").select("id,name,parent_id").order("position");
  let product = null;
  if (id !== "new") {
    const { data } = await db.from("products").select("*").eq("id", id).maybeSingle();
    if (!data) notFound();
    product = data;
  }
  const [{ data: links }, { data: sources }] = product
    ? await Promise.all([db.from("affiliate_links").select("*, affiliate_sources(name)").eq("product_id", product.id).order("created_at"), db.from("affiliate_sources").select("id,name,market").eq("active", true)])
    : [{ data: [] }, { data: [] }];
  return (<>
    <PageHead title={product ? product.name : "New product"} sub={product ? `Status: ${product.status.replace(/_/g, " ")}` : "Save first, then add affiliate links."} />
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <ProductForm product={product} categories={cats ?? []} canEdit={can(s.role, "products.edit")} role={s.role} />
      {product && <LinksPanel productId={product.id} links={(links ?? []) as any} sources={sources ?? []} canEdit={can(s.role, "affiliate.links")} />}
    </div>
  </>);
}
