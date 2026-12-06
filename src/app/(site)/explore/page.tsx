import type { Metadata } from "next";
import { getProducts } from "@/lib/data";
import { ProductCard } from "@/components/site/ProductCard";
import { Empty, Grid, PageTitle } from "@/components/site/Shell";

export const revalidate = 60;
export const metadata: Metadata = { title: "Explore products", alternates: { canonical: "/explore" } };

export default async function Explore() {
  const products = await getProducts({ limit: 60 });
  return (<>
    <PageTitle eyebrow="Explore" title="Everything worth a look" intro="Every product here is published by the LUMI team. Click through to the retailer for current price and availability." />
    {products.length ? <Grid>{products.map((p) => <ProductCard key={p.id} p={p} />)}</Grid> : <Empty title="Nothing published yet" body="Products appear here once the team publishes them." />}
  </>);
}
