import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Check, Minus } from "lucide-react";
import { getProductBySlug, getProductImages, getProducts, getRetailerOptions } from "@/lib/data";
import { formatPrice, SITE_URL } from "@/lib/utils";
import { ProductCard } from "@/components/site/ProductCard";
import { Tracker } from "@/components/site/Tracker";

export const revalidate = 60;
type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) return {};
  const desc = p.seo_description ?? p.short_description ?? undefined;
  return {
    title: p.seo_title ?? p.name, description: desc, alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title: p.name, description: desc, images: p.main_image_url ? [p.main_image_url] : undefined, type: "article" },
    twitter: { card: "summary_large_image" },
  };
}

export default async function ProductPage({ params }: P) {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) notFound();
  const [images, retailers, related] = await Promise.all([
    getProductImages(p.id), getRetailerOptions(p.id),
    p.category_id ? getProducts({ categoryIds: [p.category_id], excludeId: p.id, limit: 4 }) : Promise.resolve([]),
  ]);
  const price = p.price_verified ? formatPrice(p.price, p.currency) : null;
  const prev = p.price_verified ? formatPrice(p.previous_price, p.currency) : null;
  const crumbs = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
    { "@type": "ListItem", position: 2, name: "Explore", item: `${SITE_URL}/explore` },
    { "@type": "ListItem", position: 3, name: p.name, item: `${SITE_URL}/product/${p.slug}` } ] };
  // Editorial page about a product, not an offer: LUMI does not sell it, so no Offer/price/rating markup.
  const article = { "@context": "https://schema.org", "@type": "Article", headline: p.name, description: p.short_description ?? undefined,
    image: p.main_image_url ?? undefined, dateModified: p.updated_at, datePublished: p.published_at ?? undefined, publisher: { "@type": "Organization", name: "LUMI" } };
  const gallery = images.length ? images : p.main_image_url ? [{ url: p.main_image_url, alt: p.name }] : [];

  return (
    <article className="mx-auto max-w-7xl px-5 py-10">
      <Tracker event="product_view" productId={p.id} categoryId={p.category_id} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([crumbs, article]) }} />
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted"><Link href="/" className="hover:text-ink">Home</Link> / <Link href="/explore" className="hover:text-ink">Explore</Link> / <span className="text-ink">{p.name}</span></nav>
      <div className="grid gap-10 md:grid-cols-2">
        <div>
          <div className="relative aspect-square overflow-hidden rounded-3xl bg-paper-2 ring-1 ring-line">
            {gallery[0] ? <Image src={gallery[0].url} alt={gallery[0].alt ?? p.name} fill priority sizes="(min-width:768px) 50vw, 100vw" className="object-cover" /> : <div className="grid h-full place-items-center text-sm text-muted">Image pending</div>}
          </div>
          {gallery.length > 1 && <div className="mt-3 grid grid-cols-4 gap-3">{gallery.slice(1, 5).map((g) => (<div key={g.url} className="relative aspect-square overflow-hidden rounded-xl bg-paper-2 ring-1 ring-line"><Image src={g.url} alt={g.alt ?? p.name} fill sizes="12vw" className="object-cover" /></div>))}</div>}
        </div>
        <div>
          {p.brand && <p className="text-xs font-semibold uppercase tracking-[.18em] text-muted">{p.brand}</p>}
          <h1 className="mt-2 font-display text-4xl leading-tight">{p.name}</h1>
          {p.short_description && <p className="mt-4 text-lg text-ink-2">{p.short_description}</p>}
          <div className="mt-6 flex items-baseline gap-3">
            {price ? <><span className="text-2xl font-semibold">{price}</span>{prev && <span className="text-sm text-muted line-through">{prev}</span>}</> : <span className="text-sm text-muted">Price varies. Check the retailer for the current price.</span>}
          </div>
          {price && p.last_verified_at && <p className="mt-1 text-xs text-muted">Price noted {new Date(p.last_verified_at).toLocaleDateString("en-GB")}. It may have changed; the retailer’s price is final.</p>}
          <div className="mt-6 space-y-3">
            {retailers.length ? retailers.map((r) => (
              <a key={r.id} href={`/go/${p.id}?link=${r.id}`} rel="sponsored nofollow noopener" target="_blank" className="flex items-center justify-between rounded-full bg-ink px-6 py-3.5 text-sm font-medium text-paper transition-colors hover:bg-amber-deep">
                <span>View on {r.retailer}{r.market === "US" ? " (US)" : " (India)"} <span className="opacity-75 font-normal">(paid link)</span></span><ExternalLink className="h-4 w-4" aria-hidden />
              </a>
            )) : <p className="rounded-2xl border border-dashed border-line p-4 text-sm text-muted">No retailer link is available for this product right now.</p>}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-muted">{p.affiliate_disclosure ?? "Affiliate disclosure: LUMI may earn a commission if you buy through these links, at no extra cost to you."} <Link href="/affiliate-disclosure" className="underline">Learn more</Link>.</p>
        </div>
      </div>

      <div className="mt-14 grid gap-10 md:grid-cols-[2fr_1fr]">
        <div className="space-y-8">
          {p.full_description && <section><h2 className="font-display text-2xl">About this product</h2><div className="mt-3 whitespace-pre-line leading-relaxed text-ink-2">{p.full_description}</div></section>}
          {p.benefits.length > 0 && <section><h2 className="font-display text-2xl">Benefits</h2><ul className="mt-3 space-y-2">{p.benefits.map((b) => <li key={b} className="flex gap-2 text-ink-2"><Check className="mt-1 h-4 w-4 shrink-0 text-sage" />{b}</li>)}</ul></section>}
          {(p.pros.length > 0 || p.cons.length > 0) && <section className="grid gap-6 sm:grid-cols-2">
            {p.pros.length > 0 && <div><h2 className="font-display text-xl">Pros</h2><ul className="mt-3 space-y-2">{p.pros.map((b) => <li key={b} className="flex gap-2 text-sm text-ink-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-sage" />{b}</li>)}</ul></div>}
            {p.cons.length > 0 && <div><h2 className="font-display text-xl">Cons</h2><ul className="mt-3 space-y-2">{p.cons.map((b) => <li key={b} className="flex gap-2 text-sm text-ink-2"><Minus className="mt-0.5 h-4 w-4 shrink-0 text-ember" />{b}</li>)}</ul></div>}
          </section>}
        </div>
        {Object.keys(p.specifications ?? {}).length > 0 && <aside><h2 className="font-display text-xl">Specifications</h2><dl className="mt-3 divide-y divide-line rounded-2xl border border-line bg-white text-sm">{Object.entries(p.specifications).map(([k, v]) => <div key={k} className="flex justify-between gap-4 px-4 py-3"><dt className="text-muted">{k}</dt><dd className="text-right">{v}</dd></div>)}</dl></aside>}
      </div>

      {related.length > 0 && <section className="mt-20"><h2 className="font-display text-3xl">You might also like</h2><div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div></section>}
    </article>
  );
}
