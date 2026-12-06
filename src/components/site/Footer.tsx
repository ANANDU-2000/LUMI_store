import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

const COLS = [
  ["Discover", [["Explore", "/explore"], ["Trending", "/trending"], ["Categories", "/categories"], ["Gift guides", "/gift-guides"]]],
  ["LUMI", [["About", "/about"], ["Contact", "/contact"], ["Journal", "/articles"], ["Compare", "/compare"]]],
  ["Legal", [["Affiliate disclosure", "/affiliate-disclosure"], ["Privacy", "/privacy"], ["Terms", "/terms"], ["Cookies", "/cookies"]]],
] as const;

export function Footer() {
  return (
    <footer className="mt-24 bg-ink text-paper">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Logo tone="dark" />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-paper/60">Find products actually worth buying. LUMI is an independent discovery guide, not a store.</p>
        </div>
        {COLS.map(([h, links]) => (
          <div key={h}>
            <h2 className="text-xs font-semibold uppercase tracking-widest text-paper/50">{h}</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {links.map(([l, href]) => (<li key={href}><Link href={href} className="text-paper/80 hover:text-amber">{l}</Link></li>))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-paper/10">
        <p className="mx-auto max-w-7xl px-5 py-6 text-xs leading-relaxed text-paper/50">
          LUMI earns a commission from qualifying purchases made through links on this site, at no extra cost to you. As an Amazon Associate, LUMI earns from qualifying purchases once approved. Prices and availability are set by retailers and can change. © {new Date().getFullYear()} LUMI.
        </p>
      </div>
    </footer>
  );
}
