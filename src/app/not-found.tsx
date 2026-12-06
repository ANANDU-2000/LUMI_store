import Link from "next/link";
import { Shell } from "@/components/site/Shell";
import { EmptyArt } from "@/components/ui/Art";

export default function NotFound() {
  return (
    <Shell>
      <div className="mx-auto flex max-w-md flex-col items-center px-5 py-24 text-center">
        <EmptyArt className="h-32 w-44" />
        <p className="mt-4 text-xs font-semibold uppercase tracking-[.2em] text-amber-deep">404</p>
        <h1 className="mt-2 font-display text-4xl">We couldn’t find that page</h1>
        <p className="mt-3 text-ink-2">It may have moved, or the product is no longer published.</p>
        <Link href="/explore" className="mt-6 rounded-full bg-ink px-6 py-3 text-sm font-medium text-paper">Explore products</Link>
      </div>
    </Shell>
  );
}
