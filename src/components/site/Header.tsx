import Link from "next/link";
import { Search } from "lucide-react";
import { Logo } from "@/components/brand/Logo";

const NAV = [
  ["Explore", "/explore"],
  ["Categories", "/categories"],
  ["Trending", "/trending"],
  ["Gift guides", "/gift-guides"],
  ["Compare", "/compare"],
  ["Journal", "/articles"],
] as const;

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5">
        <Link href="/" aria-label="LUMI home"><Logo /></Link>
        <nav aria-label="Main" className="hidden items-center gap-7 text-sm text-ink-2 md:flex">
          {NAV.map(([l, h]) => (
            <Link key={h} href={h} className="transition-colors hover:text-ink">{l}</Link>
          ))}
        </nav>
        <form action="/search" className="flex items-center" role="search">
          <label className="sr-only" htmlFor="q">Search products</label>
          <div className="flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2 focus-within:border-ink">
            <Search className="h-4 w-4 text-muted" aria-hidden />
            <input id="q" name="q" placeholder="Search products" className="w-28 bg-transparent text-sm outline-none placeholder:text-muted sm:w-44" />
          </div>
        </form>
      </div>
      <nav aria-label="Mobile" className="flex gap-5 overflow-x-auto border-t border-line/60 px-5 py-2 text-sm text-ink-2 md:hidden">
        {NAV.map(([l, h]) => (<Link key={h} href={h} className="whitespace-nowrap">{l}</Link>))}
      </nav>
    </header>
  );
}
