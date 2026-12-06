import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { publicClient } from "@/lib/supabase/public";
import { SITE_URL } from "@/lib/utils";

export const revalidate = 60;
type P = { params: Promise<{ slug: string }> };
async function load(slug: string) {
  const db = publicClient();
  if (!db) return null;
  const { data } = await db.from("articles").select("*").eq("slug", slug).eq("status", "published").maybeSingle();
  return data;
}
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const a = await load((await params).slug);
  return a ? { title: a.seo_title ?? a.title, description: a.seo_description ?? a.excerpt ?? undefined, alternates: { canonical: `/articles/${a.slug}` } } : {};
}
export default async function Article({ params }: P) {
  const a = await load((await params).slug);
  if (!a) notFound();
  const ld = { "@context": "https://schema.org", "@type": "Article", headline: a.title, datePublished: a.published_at, dateModified: a.updated_at, mainEntityOfPage: `${SITE_URL}/articles/${a.slug}`, publisher: { "@type": "Organization", name: "LUMI" } };
  return (
    <article className="mx-auto max-w-2xl px-5 py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <h1 className="font-display text-4xl leading-tight">{a.title}</h1>
      <div className="mt-8 whitespace-pre-line text-lg leading-relaxed text-ink-2">{a.body}</div>
      <p className="mt-10 text-xs text-muted">This article may contain affiliate links. LUMI may earn a commission from qualifying purchases at no extra cost to you.</p>
    </article>
  );
}
