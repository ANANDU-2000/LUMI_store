import type { Metadata } from "next";
import { getProducts } from "@/lib/data";
import { ProductCard } from "@/components/site/ProductCard";
import { Empty, Grid, PageTitle } from "@/components/site/Shell";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const term = q.trim().slice(0, 80);
  const products = term ? await getProducts({ q: term }) : [];
  return (<>
    <PageTitle eyebrow="Search" title={term ? `Results for “${term}”` : "Search LUMI"} />
    {products.length ? <Grid>{products.map((p) => <ProductCard key={p.id} p={p} />)}</Grid>
      : <Empty title={term ? "No matches" : "Type something to search"} body={term ? "Try a broader word, or browse categories." : "Search by product, brand or keyword."} href="/categories" cta="Browse categories" />}
  </>);
}
