import type { Metadata } from "next";
import Link from "next/link";
import { publicClient } from "@/lib/supabase/public";
import { Empty, PageTitle } from "@/components/site/Shell";

export const revalidate = 60;
export const metadata: Metadata = { title: "Journal", alternates: { canonical: "/articles" } };

export default async function Articles() {
  const db = publicClient();
  const { data } = db ? await db.from("articles").select("title,slug,excerpt,published_at").eq("status", "published").order("published_at", { ascending: false }) : { data: [] };
  return (<>
    <PageTitle eyebrow="Journal" title="Latest articles" />
    {data?.length ? <div className="mx-auto grid max-w-7xl gap-4 px-5 md:grid-cols-2">{data.map((a) => <Link key={a.slug} href={`/articles/${a.slug}`} className="rounded-2xl border border-line bg-white p-6 hover:border-ink"><h2 className="font-display text-xl">{a.title}</h2><p className="mt-2 text-sm text-ink-2">{a.excerpt}</p></Link>)}</div>
      : <Empty title="No articles yet" body="Articles will be published here." />}
  </>);
}
