import Link from "next/link";
import Image from "next/image";
import { formatPrice } from "@/lib/utils";
import type { Product } from "@/lib/types";

export function ProductCard({ p }: { p: Product }) {
  const price = p.price_verified ? formatPrice(p.price, p.currency) : null;
  return (
    <Link href={`/product/${p.slug}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-paper-2 ring-1 ring-line transition-all duration-500 group-hover:-translate-y-1 group-hover:shadow-[0_24px_50px_-24px_rgba(21,17,14,.35)]">
        {p.main_image_url ? (
          <Image src={p.main_image_url} alt={p.name} fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-muted">Image pending</div>
        )}
        {p.trending && <span className="absolute left-3 top-3 rounded-full bg-ink px-2.5 py-1 text-[11px] font-medium text-paper">Trending</span>}
      </div>
      <div className="mt-3.5 px-0.5">
        {p.brand && <p className="text-[11px] font-medium uppercase tracking-widest text-muted">{p.brand}</p>}
        <h3 className="mt-0.5 line-clamp-2 font-display text-lg leading-snug">{p.name}</h3>
        <div className="mt-1 flex items-center gap-2 text-sm text-ink-2">
          {price ? <span>{price}</span> : <span className="text-muted">Check retailer for price</span>}
        </div>
      </div>
    </Link>
  );
}
