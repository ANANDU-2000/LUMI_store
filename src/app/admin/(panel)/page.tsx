import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/auth";
import { Card, PageHead, Stat } from "@/components/admin/kit";

export default async function Overview() {
  const s = (await getSession())!;
  const db = await createClient();
  const count = async (t: string, f?: (q: any) => any) => { const q = db.from(t).select("id", { count: "exact", head: true }); return (await (f ? f(q) : q)).count ?? 0; };
  const [total, published, drafts, sources, review] = await Promise.all([
    count("products"), count("products", (q) => q.eq("status", "published")), count("products", (q) => q.in("status", ["draft", "research"])),
    count("affiliate_sources", (q) => q.eq("active", true)), count("products", (q) => q.eq("status", "ready_for_review")),
  ]);
  return (<>
    <PageHead title={`Hello${s.fullName ? `, ${s.fullName}` : ""}`} sub="Live counts straight from the database." />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      <Stat label="Total products" value={total} /><Stat label="Published" value={published} /><Stat label="Draft / research" value={drafts} />
      <Stat label="Awaiting review" value={review} /><Stat label="Active affiliate sources" value={sources} />
    </div>
    <div className="mt-6 grid gap-4 lg:grid-cols-2">
      <Card title="Start here">
        <ol className="list-decimal space-y-2 pl-5 text-sm text-ink-2">
          <li><Link className="underline" href="/admin/products/new">Add a product</Link> and attach at least one affiliate link.</li>
          <li>Run the link check, then set the status to Published (admins only).</li>
          <li><Link className="underline" href="/admin/homepage">Choose which products appear on the homepage</Link>.</li>
          <li>Check <Link className="underline" href="/admin/settings">Setup</Link> for Amazon, Flipkart and social status.</li>
        </ol>
      </Card>
      <Card title="Reminder"><p className="text-sm text-ink-2">Clicks are not sales. Revenue appears in Analytics only when you import a report from an affiliate network.</p></Card>
    </div>
  </>);
}
