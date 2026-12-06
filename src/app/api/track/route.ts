import { NextResponse } from "next/server";
import { z } from "zod";
import { adminClient } from "@/lib/supabase/admin";
import { rateLimit, visitorInfo } from "@/lib/visitor";

const schema = z.object({
  event: z.enum(["page_view", "product_view"]),
  path: z.string().max(300).optional(),
  productId: z.string().uuid().optional(),
  categoryId: z.string().uuid().nullish(),
  referrer: z.string().max(300).nullish(),
});

export async function POST(req: Request) {
  const v = visitorInfo(req);
  if (!rateLimit(`track:${v.hash}`, 120, 60_000)) return new NextResponse(null, { status: 429 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new NextResponse(null, { status: 400 });
  const db = adminClient();
  if (!db) return new NextResponse(null, { status: 204 });
  const d = parsed.data;
  await db.from("analytics_events").insert({ event: d.event, path: d.path, product_id: d.productId ?? null, category_id: d.categoryId ?? null, market: v.market, visitor_hash: v.hash, referrer: d.referrer ?? null });
  return new NextResponse(null, { status: 204 });
}
