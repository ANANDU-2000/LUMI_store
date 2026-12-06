import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { adminClient } from "@/lib/supabase/admin";
import { isApprovedDestination, pickLink, type LinkRow } from "@/lib/redirect";
import { rateLimit, visitorInfo } from "@/lib/visitor";

/** Outbound affiliate redirect. The destination is read from the database, never from the query string. */
export async function GET(req: NextRequest, ctx: { params: Promise<{ productId: string }> }) {
  const { productId } = await ctx.params;
  if (!z.string().uuid().safeParse(productId).success) return new NextResponse("Not found", { status: 404 });
  const v = visitorInfo(req);
  if (!rateLimit(`go:${v.hash}`, 60, 60_000)) return new NextResponse("Too many requests", { status: 429 });
  const db = adminClient();
  if (!db) return new NextResponse("Service unavailable", { status: 503 });

  const { data: product } = await db.from("products").select("id,status").eq("id", productId).maybeSingle();
  if (!product || product.status !== "published") return new NextResponse("Not found", { status: 404 });

  const { data: links } = await db.from("affiliate_links").select("id,market,destination_url,is_primary,active,status,source_id").eq("product_id", productId);
  const rows = (links ?? []) as (LinkRow & { source_id: string | null })[];
  const wanted = req.nextUrl.searchParams.get("link");
  const chosen = (wanted && z.string().uuid().safeParse(wanted).success ? rows.find((l) => l.id === wanted && l.active && l.status !== "broken") : null) ?? pickLink(rows, v.market);
  if (!chosen) return new NextResponse("No retailer link available for this product.", { status: 404 });

  const approved = rows.map((l) => l.destination_url);
  if (!isApprovedDestination(chosen.destination_url, approved)) return new NextResponse("Destination rejected", { status: 400 });

  await db.from("affiliate_clicks").insert({ link_id: chosen.id, product_id: productId, source_id: chosen.source_id, market: chosen.market, visitor_hash: v.hash, referrer: req.headers.get("referer"), user_agent: (req.headers.get("user-agent") ?? "").slice(0, 200) });
  return NextResponse.redirect(chosen.destination_url, { status: 302, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" } });
}
