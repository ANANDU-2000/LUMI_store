import type { Metadata } from "next";
import Link from "next/link";
import { getCategories } from "@/lib/data";
import { Empty, PageTitle } from "@/components/site/Shell";

export const revalidate = 60;
export const metadata: Metadata = { title: "Categories", alternates: { canonical: "/categories" } };

export default async function Categories() {
  const cats = await getCategories();
  return (<>
    <PageTitle eyebrow="Browse" title="Categories" />
    {cats.length ? (
      <div className="mx-auto grid max-w-7xl gap-4 px-5 sm:grid-cols-2 lg:grid-cols-3">
        {cats.map((c) => (
          <Link key={c.id} href={`/category/${c.slug}`} className="rounded-2xl border border-line bg-white p-6 transition-all hover:-translate-y-1 hover:border-ink hover:shadow-lg">
            <h2 className="font-display text-xl">{c.name}</h2>
            {c.description && <p className="mt-2 text-sm text-ink-2">{c.description}</p>}
          </Link>
        ))}
      </div>
    ) : <Empty title="No categories yet" body="Categories are created in the admin dashboard." />}
  </>);
}
