import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { PageHead } from "@/components/admin/kit";
import { SectionList } from "./SectionList";

export default async function HomepageAdmin() {
  const s = (await getSession())!;
  const db = await createClient();
  const [{ data: sections }, { data: picks }, { data: products }] = await Promise.all([
    db.from("homepage_sections").select("*").order("position"),
    db.from("homepage_products").select("section_id,product_id,position").order("position"),
    db.from("products").select("id,name,status").in("status", ["published", "approved", "scheduled"]).order("name"),
  ]);
  return (<>
    <PageHead title="Homepage" sub="Control every section: order, titles, visibility and products. Only published products show on the live site." />
    <SectionList canEdit={can(s.role, "homepage.manage")} sections={sections ?? []} picks={picks ?? []} products={products ?? []} />
  </>);
}
