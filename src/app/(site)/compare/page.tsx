import type { Metadata } from "next";
import Link from "next/link";
import { getProducts } from "@/lib/data";
import { formatPrice } from "@/lib/utils";
import { Empty, PageTitle } from "@/components/site/Shell";

export const metadata: Metadata = { title: "Compare products", alternates: { canonical: "/compare" } };

export default async function Compare({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const { p = "" } = await searchParams;
  const slugs = p.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 3);
  const all = await getProducts({ limit: 100 });
  const picked = all.filter((x) => slugs.includes(x.slug));
  return (<>
    <PageTitle eyebrow="Compare" title="Side by side" intro="Facts only: specifications, pros and cons entered by the team." />
    {picked.length >= 2 ? (
      <div className="mx-auto max-w-7xl overflow-x-auto px-5">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead><tr><th className="w-40" />{picked.map((x) => <th key={x.id} className="p-3 align-top font-display text-lg"><Link href={`/product/${x.slug}`} className="hover:underline">{x.name}</Link></th>)}</tr></thead>
          <tbody className="[&_td]:border-t [&_td]:border-line [&_td]:p-3 [&_th]:border-t [&_th]:border-line [&_th]:p-3 [&_th]:text-muted">
            <tr><th>Brand</th>{picked.map((x) => <td key={x.id}>{x.brand ?? "—"}</td>)}</tr>
            <tr><th>Price</th>{picked.map((x) => <td key={x.id}>{(x.price_verified && formatPrice(x.price, x.currency)) || "Check retailer"}</td>)}</tr>
            <tr><th>Pros</th>{picked.map((x) => <td key={x.id}>{x.pros.join(", ") || "—"}</td>)}</tr>
            <tr><th>Cons</th>{picked.map((x) => <td key={x.id}>{x.cons.join(", ") || "—"}</td>)}</tr>
          </tbody>
        </table>
      </div>
    ) : (
      <div className="mx-auto max-w-3xl px-5">
        {all.length >= 2 ? <><p className="mb-4 text-sm text-ink-2">Pick two or three products:</p><ul className="grid gap-2 sm:grid-cols-2">{all.slice(0, 20).map((x) => <li key={x.id}><Link className="block rounded-xl border border-line bg-white px-4 py-3 text-sm hover:border-ink" href={`/compare?p=${[...new Set([...slugs, x.slug])].slice(0, 3).join(",")}`}>{x.name}{slugs.includes(x.slug) ? " ✓" : ""}</Link></li>)}</ul></>
          : <Empty title="Not enough products yet" body="Comparisons need at least two published products." />}
      </div>
    )}
  </>);
}
