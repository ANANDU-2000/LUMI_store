import type { MetadataRoute } from "next";
import { getCategories, getProducts } from "@/lib/data";
import { publicClient } from "@/lib/supabase/public";
import { SITE_URL } from "@/lib/utils";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [cats, products] = await Promise.all([getCategories(), getProducts({ limit: 1000 })]);
  const db = publicClient();
  const { data: arts } = db ? await db.from("articles").select("slug,updated_at").eq("status", "published") : { data: [] };
  const fixed = ["", "/explore", "/trending", "/best-rated", "/categories", "/compare", "/gift-guides", "/articles", "/about", "/contact", "/affiliate-disclosure", "/privacy", "/terms", "/cookies"];
  return [
    ...fixed.map((p) => ({ url: `${SITE_URL}${p}` })),
    ...cats.map((c) => ({ url: `${SITE_URL}/category/${c.slug}` })),
    ...products.map((p) => ({ url: `${SITE_URL}/product/${p.slug}`, lastModified: p.updated_at })),
    ...(arts ?? []).map((a) => ({ url: `${SITE_URL}/articles/${a.slug}`, lastModified: a.updated_at })),
  ];
}
