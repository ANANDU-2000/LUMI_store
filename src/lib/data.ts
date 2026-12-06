import { publicClient } from "@/lib/supabase/public";
import { adminClient } from "@/lib/supabase/admin";
import type { Category, HomepageSection, Product } from "@/lib/types";

const PRODUCT_COLS = "*";

export async function getCategories(): Promise<Category[]> {
  const db = publicClient();
  if (!db) return [];
  const { data } = await db.from("categories").select("*").eq("visible", true).order("position");
  return (data as Category[]) ?? [];
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const db = publicClient();
  if (!db) return null;
  const { data } = await db.from("categories").select("*").eq("slug", slug).eq("visible", true).maybeSingle();
  return (data as Category) ?? null;
}

export interface ProductQuery {
  categoryIds?: string[];
  q?: string;
  trending?: boolean;
  featured?: boolean;
  limit?: number;
  excludeId?: string;
}

export async function getProducts(opts: ProductQuery = {}): Promise<Product[]> {
  const db = publicClient();
  if (!db) return [];
  let q = db.from("products").select(PRODUCT_COLS).eq("status", "published");
  if (opts.categoryIds?.length) q = q.in("category_id", opts.categoryIds);
  if (opts.trending) q = q.eq("trending", true);
  if (opts.featured) q = q.eq("featured", true);
  if (opts.excludeId) q = q.neq("id", opts.excludeId);
  if (opts.q) {
    const term = opts.q.replace(/[%,()]/g, " ").trim().slice(0, 80);
    if (term) q = q.or(`name.ilike.%${term}%,short_description.ilike.%${term}%,brand.ilike.%${term}%`);
  }
  const { data } = await q.order("published_at", { ascending: false, nullsFirst: false }).limit(opts.limit ?? 48);
  return (data as Product[]) ?? [];
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const db = publicClient();
  if (!db) return null;
  const { data } = await db.from("products").select("*").eq("slug", slug).eq("status", "published").maybeSingle();
  return (data as Product) ?? null;
}

export async function getProductImages(productId: string): Promise<{ url: string; alt: string | null }[]> {
  const db = publicClient();
  if (!db) return [];
  const { data } = await db.from("product_images").select("url,alt").eq("product_id", productId).order("position");
  return data ?? [];
}

/** Retailer options for a product. Destination URLs are never sent to the browser; buttons go through /go. */
export async function getRetailerOptions(productId: string) {
  const db = adminClient();
  if (!db) return [];
  const { data } = await db
    .from("affiliate_links")
    .select("id,market,is_primary,status,affiliate_sources(name)")
    .eq("product_id", productId)
    .eq("active", true)
    .neq("status", "broken");
  return (data ?? []).map((l: any) => ({
    id: l.id as string,
    market: l.market as "IN" | "US",
    isPrimary: l.is_primary as boolean,
    retailer: (l.affiliate_sources?.name as string | undefined) ?? "Retailer",
  }));
}

export async function getHomepage(): Promise<{ section: HomepageSection; products: Product[] }[]> {
  const db = publicClient();
  if (!db) return [];
  const { data: sections } = await db.from("homepage_sections").select("*").eq("enabled", true).order("position");
  if (!sections?.length) return [];
  const { data: links } = await db
    .from("homepage_products")
    .select("section_id,position,products(*)")
    .in("section_id", sections.map((s) => s.id))
    .order("position");
  return (sections as HomepageSection[]).map((section) => ({
    section,
    products: (links ?? [])
      .filter((l: any) => l.section_id === section.id && l.products?.status === "published")
      .map((l: any) => l.products as Product),
  }));
}
