import { redirect } from "next/navigation";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { AdminNav } from "@/components/admin/Nav";
import { getSession } from "@/lib/auth";
import { signOut } from "../actions";

export const metadata = { title: "LUMI Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession();
  if (!s) redirect("/admin/login");
  return (
    <div className="min-h-screen bg-paper lg:grid lg:grid-cols-[230px_1fr]">
      <aside className="border-b border-line bg-white p-4 lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
        <Link href="/admin" className="mb-4 block"><Logo /></Link>
        <AdminNav />
        <div className="mt-6 hidden border-t border-line pt-4 text-xs text-ink-2 lg:block">
          <p className="truncate">{s.email}</p>
          <p className="capitalize text-muted">{s.role}</p>
          <form action={signOut}><button className="mt-3 flex items-center gap-1.5 hover:text-ink"><LogOut className="h-3.5 w-3.5" />Sign out</button></form>
          <Link href="/" target="_blank" className="mt-3 block hover:text-ink">View site ↗</Link>
        </div>
      </aside>
      <main className="min-w-0 p-5 lg:p-8">{children}</main>
    </div>
  );
}
