import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCategories, getCategoryBySlug, getProducts } from "@/lib/data";
import { ProductCard } from "@/components/site/ProductCard";
import { Empty, Grid, PageTitle } from "@/components/site/Shell";

export const revalidate = 60;
type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const c = await getCategoryBySlug(slug);
  if (!c) return {};
  return { title: c.seo_title ?? c.name, description: c.seo_description ?? c.description ?? undefined, alternates: { canonical: `/category/${c.slug}` } };
}

export default async function CategoryPage({ params }: P) {
  const { slug } = await params;
  const cat = await getCategoryBySlug(slug);
  if (!cat) notFound();
  const all = await getCategories();
  const ids = [cat.id, ...all.filter((c) => c.parent_id === cat.id).map((c) => c.id)];
  const products = await getProducts({ categoryIds: ids });
  return (<>
    <PageTitle eyebrow="Category" title={cat.name} intro={cat.description ?? undefined} />
    {products.length ? <Grid>{products.map((p) => <ProductCard key={p.id} p={p} />)}</Grid> : <Empty title="Nothing here yet" body="No published products in this category." href="/explore" cta="Explore everything" />}
  </>);
}
