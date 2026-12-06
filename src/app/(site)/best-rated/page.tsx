import type { Metadata } from "next";
import { getProducts } from "@/lib/data";
import { ProductCard } from "@/components/site/ProductCard";
import { Empty, Grid, PageTitle } from "@/components/site/Shell";

export const revalidate = 60;
export const metadata: Metadata = { title: "Editor's top picks", alternates: { canonical: "/best-rated" } };

export default async function TopPicks() {
  const products = await getProducts({ featured: true });
  return (<>
    <PageTitle eyebrow="Top picks" title="Editor's recommendations" intro="LUMI does not display star ratings it has not earned. These are the products our editors would pick first." />
    {products.length ? <Grid>{products.map((p) => <ProductCard key={p.id} p={p} />)}</Grid> : <Empty title="No top picks yet" body="Featured products appear here." />}
  </>);
}
