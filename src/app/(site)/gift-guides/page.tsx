import type { Metadata } from "next";
import Link from "next/link";
import { publicClient } from "@/lib/supabase/public";
import { Empty, PageTitle } from "@/components/site/Shell";

export const revalidate = 60;
export const metadata: Metadata = { title: "Gift guides", alternates: { canonical: "/gift-guides" } };

export default async function GiftGuides() {
  const db = publicClient();
  const { data } = db ? await db.from("articles").select("title,slug,excerpt").eq("status", "published").eq("kind", "gift_guide").order("published_at", { ascending: false }) : { data: [] };
  return (<>
    <PageTitle eyebrow="Gifts" title="Gift guides" />
    {data?.length ? <div className="mx-auto grid max-w-7xl gap-4 px-5 md:grid-cols-2">{data.map((a) => <Link key={a.slug} href={`/articles/${a.slug}`} className="rounded-2xl border border-line bg-white p-6 hover:border-ink"><h2 className="font-display text-xl">{a.title}</h2><p className="mt-2 text-sm text-ink-2">{a.excerpt}</p></Link>)}</div>
      : <Empty title="No gift guides yet" body="Guides will be published here." />}
  </>);
}
