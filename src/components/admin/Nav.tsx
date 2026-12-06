"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Boxes, Home, Link2, LayoutGrid, Megaphone, Settings, Sparkles, Users, ScrollText, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  ["Overview", "/admin", Home], ["Products", "/admin/products", Boxes], ["Categories", "/admin/categories", LayoutGrid],
  ["Homepage", "/admin/homepage", LayoutGrid], ["Articles", "/admin/articles", FileText], ["Affiliate", "/admin/affiliate", Link2],
  ["AI assistant", "/admin/ai", Sparkles], ["Social studio", "/admin/social", Megaphone], ["Analytics", "/admin/analytics", BarChart3],
  ["Staff", "/admin/staff", Users], ["Audit log", "/admin/audit", ScrollText], ["Setup", "/admin/settings", Settings],
] as const;

export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto lg:flex-col">
      {ITEMS.map(([l, h, Icon]) => {
        const active = h === "/admin" ? path === h : path.startsWith(h);
        return (
          <Link key={h} href={h} className={cn("flex items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm transition-colors", active ? "bg-ink text-paper" : "text-ink-2 hover:bg-paper-2")}>
            <Icon className="h-4 w-4" aria-hidden />{l}
          </Link>
        );
      })}
    </nav>
  );
}
