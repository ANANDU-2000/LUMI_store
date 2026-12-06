import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getCategories, getHomepage } from "@/lib/data";
import { ClickFlowArt, SparkleGlyph } from "@/components/ui/Art";
import { HeroBackdrop } from "@/components/ui/HeroBackdrop";
import { HeroShowcase } from "@/components/ui/HeroShowcase";
import { Reveal } from "@/components/ui/Reveal";
import { ProductCard } from "@/components/site/ProductCard";
import { cn } from "@/lib/utils";

const PILLARS = [
  "Hand-vetted everyday essentials",
  "Direct links to trusted retailers",
  "Zero clutter, zero markup",
  "Updated daily by our editors",
  "Side-by-side product comparisons",
  "Curated gift guides & seasonal picks",
];

export const revalidate = 60;

export default async function Home() {
  const [sections, cats] = await Promise.all([getHomepage(), getCategories()]);
  const hero = sections.find((s) => s.section.kind === "hero")?.section;
  const rest = sections.filter((s) => s.section.kind !== "hero");
  const top = cats.filter((c) => c.parent_id);

  return (
    <>
      <section className="relative overflow-hidden grain">
        <HeroBackdrop />
        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 md:grid-cols-2 md:py-24">
          <div className="rise">
            <p className="inline-flex items-center gap-2 rounded-full border border-amber-deep/20 bg-white/70 px-3 py-1 text-xs font-semibold uppercase tracking-[.2em] text-amber-deep backdrop-blur-sm">
              <SparkleGlyph className="h-3.5 w-3.5" />
              Independent product discovery
            </p>
            <h1 className="mt-4 font-display text-5xl leading-[1.04] md:text-7xl">{hero?.title ?? "Find products actually worth buying."}</h1>
            <p className="mt-5 max-w-lg text-lg text-ink-2">{hero?.subtitle ?? "Hand-picked finds for home and everyday life. No checkout, no clutter. Just good products, linked to trusted retailers."}</p>
            <form action="/search" className="mt-8 flex max-w-md items-center gap-2 rounded-full border border-ink/15 bg-white/95 p-1.5 pl-5 shadow-sm backdrop-blur-sm focus-within:border-ink">
              <label htmlFor="hq" className="sr-only">Search products</label>
              <input id="hq" name="q" placeholder="Try “kitchen organiser”" className="w-full bg-transparent text-sm outline-none" />
              <button className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-amber-deep">Search</button>
            </form>
          </div>
          <HeroShowcase />
        </div>
      </section>

      <div aria-hidden="true" className="overflow-hidden border-y border-line bg-paper-2/70 py-3">
        <div className="marquee-track gap-8 text-xs font-medium uppercase tracking-[.18em] text-ink-2">
          {[...PILLARS, ...PILLARS].map((label, i) => (
            <span key={i} className="inline-flex shrink-0 items-center gap-3">
              <SparkleGlyph className="h-3.5 w-3.5 text-amber-deep" />
              {label}
            </span>
          ))}
        </div>
      </div>

      {rest.length === 0 && (
        <section className="mx-auto max-w-7xl px-5 py-10">
          <div className="rounded-3xl border border-dashed border-line bg-white/60 p-10 text-center">
            <h2 className="font-display text-2xl">The shelves are being stocked</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-ink-2">No products are published yet. They appear here as soon as the team publishes them from the admin dashboard.</p>
          </div>
        </section>
      )}

      {rest.map(({ section, products }) => {
        const tinted = section.variant === "tinted";
        const dark = section.variant === "dark";
        const visibility = cn(!section.show_desktop && "md:hidden", !section.show_mobile && "hidden md:block");
        if (section.kind === "categories") {
          if (!top.length) return null;
          return (
            <section key={section.id} className={cn("mx-auto max-w-7xl px-5 py-14", visibility)}>
              <Reveal><h2 className="font-display text-3xl md:text-4xl">{section.title}</h2></Reveal>
              <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
                {top.slice(0, 8).map((c, i) => (
                  <Reveal key={c.id} delay={i * 0.04}>
                    <Link href={`/category/${c.slug}`} className="group flex h-36 flex-col justify-between rounded-2xl border border-line bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:border-ink hover:shadow-lg">
                      <span className="grid h-9 w-9 place-items-center rounded-full bg-paper-2 text-sm font-semibold text-amber-deep transition-colors group-hover:bg-amber group-hover:text-ink">{c.name[0]}</span>
                      <span className="flex items-end justify-between font-display text-lg leading-tight">{c.name}<ArrowRight className="h-4 w-4 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" /></span>
                    </Link>
                  </Reveal>
                ))}
              </div>
            </section>
          );
        }
        if (section.kind === "products") {
          if (!products.length) return null;
          return (
            <section key={section.id} className={cn(tinted && "bg-paper-2/70", dark && "bg-ink text-paper", visibility)}>
              <div className="mx-auto max-w-7xl px-5 py-14">
                <Reveal><h2 className="font-display text-3xl md:text-4xl">{section.title}</h2>{section.subtitle && <p className="mt-2 text-ink-2">{section.subtitle}</p>}</Reveal>
                <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
                  {products.map((p, i) => (<Reveal key={p.id} delay={(i % 4) * 0.05}><ProductCard p={p} /></Reveal>))}
                </div>
              </div>
            </section>
          );
        }
        if (section.kind === "comparison" && products.length >= 2) {
          return (
            <section key={section.id} className={cn("bg-paper-2/70", visibility)}>
              <div className="mx-auto max-w-7xl px-5 py-14">
                <Reveal><h2 className="font-display text-3xl md:text-4xl">{section.title}</h2></Reveal>
                <div className="mt-8 grid gap-6 md:grid-cols-2">
                  {products.slice(0, 2).map((p) => (<ProductCard key={p.id} p={p} />))}
                </div>
                <Link href={`/compare?p=${products.slice(0, 2).map((p) => p.slug).join(",")}`} className="mt-8 inline-flex items-center gap-2 text-sm font-medium underline underline-offset-4">Compare side by side <ArrowRight className="h-4 w-4" /></Link>
              </div>
            </section>
          );
        }
        if (section.kind === "newsletter") return null; // shown only when a real mailing provider is connected
        return null;
      })}

      <section className="mx-auto max-w-4xl px-5 py-14">
        <Reveal>
          <h2 className="text-center font-display text-3xl">How LUMI works</h2>
          <ClickFlowArt className="mx-auto mt-6 w-full max-w-xl" />
          <p className="mx-auto mt-4 max-w-xl text-center text-sm text-ink-2">LUMI is not a store. You discover a product here, then click through to the retailer to buy. We may earn a commission from qualifying purchases, at no extra cost to you.</p>
        </Reveal>
      </section>
    </>
  );
}
