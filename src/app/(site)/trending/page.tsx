import type { Metadata } from "next";
import { getProducts } from "@/lib/data";
import { ProductCard } from "@/components/site/ProductCard";
import { Empty, Grid, PageTitle } from "@/components/site/Shell";

export const revalidate = 60;
export const metadata: Metadata = { title: "Trending products", alternates: { canonical: "/trending" } };

export default async function Trending() {
  const products = await getProducts({ trending: true });
  return (<>
    <PageTitle eyebrow="Trending" title="What the team is watching" intro="Marked as trending by LUMI editors, not by automated popularity claims." />
    {products.length ? <Grid>{products.map((p) => <ProductCard key={p.id} p={p} />)}</Grid> : <Empty title="No trending picks yet" body="Check back soon." />}
  </>);
}
