import { Header } from "./Header";
import { Footer } from "./Footer";
import { EmptyArt } from "@/components/ui/Art";
import Link from "next/link";

export function Shell({ children }: { children: React.ReactNode }) {
  return (<><Header /><main id="main">{children}</main><Footer /></>);
}

export function PageTitle({ eyebrow, title, intro }: { eyebrow?: string; title: string; intro?: string }) {
  return (
    <div className="mx-auto max-w-7xl px-5 pb-10 pt-14">
      {eyebrow && <p className="text-xs font-semibold uppercase tracking-[.2em] text-amber-deep">{eyebrow}</p>}
      <h1 className="mt-2 max-w-3xl font-display text-4xl leading-tight md:text-5xl">{title}</h1>
      {intro && <p className="mt-4 max-w-2xl text-lg text-ink-2">{intro}</p>}
    </div>
  );
}

export function Empty({ title, body, href, cta }: { title: string; body: string; href?: string; cta?: string }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-20 text-center">
      <EmptyArt className="h-28 w-40" />
      <h2 className="mt-4 font-display text-2xl">{title}</h2>
      <p className="mt-2 text-sm text-ink-2">{body}</p>
      {href && cta && <Link href={href} className="mt-5 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper">{cta}</Link>}
    </div>
  );
}

export function Grid({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-5 gap-y-10 px-5 lg:grid-cols-4">{children}</div>;
}
